"""
backend/tests/test_belagavi_advisory.py — JalDrishti Final Phase
Comprehensive unit and API tests for Belagavi-only rainfall integration and
transparent rule-based crop suitability advisory.

All test data uses clearly labelled synthetic test fixtures; synthetic fixtures
are never presented as actual observed measurements.
"""

import sys
from datetime import date, timedelta
from pathlib import Path

import pandas as pd
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402
from db.database import get_db  # noqa: E402
from app.models.station import Base, BelagaviRainfallObservation, DWLRReading, Station  # noqa: E402
from app.services.belagavi_geography import list_belagavi_taluks, resolve_belagavi_taluk  # noqa: E402
from app.services.belagavi_rainfall import summarize_taluk_rainfall_df  # noqa: E402
from app.services.belagavi_crop_advisory import evaluate_belagavi_crop_advisory  # noqa: E402

TEST_DB_URL = "sqlite:///:memory:"
test_engine = create_engine(
    TEST_DB_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
Base.metadata.create_all(bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


def _make_synthetic_rainfall_fixture(
    taluk_name: str,
    zone_season_mm: float = 750.0,
    rainy_days: int = 45,
    max_dry_spell: int = 10,
    dev_pct: float = 0.0,
    target_year: int = 2025,
) -> dict:
    """Clearly labelled synthetic rainfall summary fixture for unit testing rules."""
    return {
        "available": True,
        "taluk": taluk_name,
        "season": "kharif",
        "target_year": target_year,
        "observation_type": "synthetic_test_fixture",
        "units": "mm",
        "seasonal_summary": {
            "total_mm": zone_season_mm,
            "rainy_days": rainy_days,
            "max_consecutive_dry_spell_days": max_dry_spell,
            "observed_days": 122,
            "expected_days": 122,
            "is_complete_season": True,
            "deviation_vs_observed_baseline_pct": dev_pct,
        },
        "annual_summary": {
            "total_mm": zone_season_mm + 120.0,
            "documented_annual_normal_mm": 664.5,
        },
    }


def _make_synthetic_gw_fixture(
    taluk_name: str,
    station_count: int = 2,
    mean_depth: float = 6.5,
    trend: str = "no_clear_trend",
    gec_status: str = "Safe",
    soe_pct: float | None = 62.0,
) -> dict:
    """Clearly labelled synthetic groundwater context fixture for unit testing rules."""
    return {
        "available": station_count > 0 or gec_status != "Unassessed",
        "taluk": taluk_name,
        "station_count": station_count,
        "stations_with_readings": station_count,
        "latest_depth_mean_mbgl": mean_depth if station_count > 0 else None,
        "premonsoon_trend_direction": trend,
        "official_gec_status": gec_status,
        "official_soe_pct": soe_pct,
        "official_note_en": f"Official CGWB GEC-2015 taluk classification: {gec_status}.",
        "official_note_kn": f"ಅಧಿಕೃತ CGWB ಜಿ.ಇ.ಸಿ-2015 ವರ್ಗೀಕರಣ: {gec_status}.",
        "safety_note_en": "CGWB observation station depth is not a farm borewell supply guarantee.",
        "safety_note_kn": "CGWB ವೀಕ್ಷಣಾ ಕೇಂದ್ರದ ಆಳವು ವೈಯಕ್ತಿಕ ಕೊಳವೆಬಾವಿ ನೀರಿನ ಖಾತರಿ ಅಲ್ಲ.",
    }


class TestBelagaviGeographyAndZones:
    def test_all_15_official_taluks_supported(self):
        taluks = list_belagavi_taluks()
        names = {t["taluk"] for t in taluks}
        expected = {
            "Athani", "Bailhongal", "Belagavi", "Chikkodi", "Gokak",
            "Hukkeri", "Kagwad", "Khanapur", "Kittur", "Mudalagi",
            "Nippani", "Raibag", "Ramdurg", "Saundatti", "Yaragatti",
        }
        assert names == expected

    def test_agro_climatic_zone_assignments_and_aliases(self):
        assert resolve_belagavi_taluk("Khanapur")["zone_id"] == "hilly"
        assert resolve_belagavi_taluk("Belagavi")["zone_id"] == "northern_transitional"
        assert resolve_belagavi_taluk("Chikodi")["taluk"] == "Chikkodi"
        assert resolve_belagavi_taluk("Nipani")["zone_id"] == "northern_transitional"
        assert resolve_belagavi_taluk("Kittur")["zone_id"] == "northern_transitional"
        assert resolve_belagavi_taluk("Athni")["zone_id"] == "northern_dry"
        assert resolve_belagavi_taluk("Raybag")["taluk"] == "Raibag"
        assert resolve_belagavi_taluk("Savadathi")["taluk"] == "Saundatti"
        assert resolve_belagavi_taluk("Yaragatti")["zone_id"] == "northern_dry"

    def test_unmapped_or_out_of_district_taluk_returns_none(self):
        assert resolve_belagavi_taluk("Anekal") is None
        assert resolve_belagavi_taluk("Kalaburagi") is None
        assert resolve_belagavi_taluk("UnknownTalukXYZ") is None
        assert resolve_belagavi_taluk("") is None


class TestBelagaviRainfallAnalytics:
    def test_missing_observations_not_zero_filled_and_gaps_break_dry_spells(self):
        taluk_meta = resolve_belagavi_taluk("Athani")
        # Construct synthetic daily fixture with a missing 5-day gap between dry streaks
        rows = []
        base = date(2025, 6, 1)
        # Days 0..4: dry (0 mm) -> 5 dry days
        for i in range(5):
            rows.append({
                "station_code": "SYN_STN_1",
                "station_name": "Synthetic Test Gauge",
                "observation_date": base + timedelta(days=i),
                "rainfall_mm": 0.0,
                "source": "Synthetic Test Fixture",
                "observation_type": "observed",
                "quality_flag": "OBSERVED",
            })
        # Days 5..9: missing gap (no rows or NULL/MISSING)
        rows.append({
            "station_code": "SYN_STN_1",
            "station_name": "Synthetic Test Gauge",
            "observation_date": base + timedelta(days=6),
            "rainfall_mm": None,
            "source": "Synthetic Test Fixture",
            "observation_type": "observed",
            "quality_flag": "MISSING",
        })
        # Days 10..15: dry (1.0 mm < 2.5) -> 6 dry days
        for i in range(10, 16):
            rows.append({
                "station_code": "SYN_STN_1",
                "station_name": "Synthetic Test Gauge",
                "observation_date": base + timedelta(days=i),
                "rainfall_mm": 1.0,
                "source": "Synthetic Test Fixture",
                "observation_type": "observed",
                "quality_flag": "OBSERVED",
            })
        # Day 16: rainy day (15.0 mm >= 2.5)
        rows.append({
            "station_code": "SYN_STN_1",
            "station_name": "Synthetic Test Gauge",
            "observation_date": base + timedelta(days=16),
            "rainfall_mm": 15.0,
            "source": "Synthetic Test Fixture",
            "observation_type": "observed",
            "quality_flag": "OBSERVED",
        })
        # Suspect outlier excluded
        rows.append({
            "station_code": "SYN_STN_1",
            "station_name": "Synthetic Test Gauge",
            "observation_date": base + timedelta(days=17),
            "rainfall_mm": 830.0,
            "source": "Synthetic Test Fixture",
            "observation_type": "observed",
            "quality_flag": "SUSPECT_OUTLIER",
        })

        res = summarize_taluk_rainfall_df(pd.DataFrame(rows), taluk_meta, season="kharif", target_year=2025)
        assert res["available"] is True
        ss = res["seasonal_summary"]
        assert ss["observed_days"] == 12
        assert ss["is_complete_season"] is False
        assert ss["rainy_days"] == 1
        assert ss["total_mm"] == pytest.approx(21.0, abs=0.1)
        # Crucial: missing gap broke the streak, so max dry spell is 6 (NOT 16!)
        assert ss["max_consecutive_dry_spell_days"] == 6
        assert res["data_quality"]["suspect_outliers_excluded"] == 1
        assert res["data_quality"]["missing_records_count"] == 1


class TestBelagaviCropAdvisoryRules:
    def test_northern_dry_region_rainfed_kharif(self):
        rf = _make_synthetic_rainfall_fixture("Athani", zone_season_mm=340.0, rainy_days=28, max_dry_spell=16)
        gw = _make_synthetic_gw_fixture("Athani", station_count=4, gec_status="Semi-Critical", soe_pct=85.5)
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Athani",
            season="kharif",
            soil_type="black",
            irrigation="rainfed",
            rainfall_summary_override=rf,
            groundwater_context_override=gw,
        )
        assert res["advisory_status"] == "Suitable Candidate"
        assert res["agro_climatic_zone"]["zone_id"] == "northern_dry"
        assert 1 <= len(res["candidates"]) <= 3
        crop_ids = {c["crop_id"] for c in res["candidates"]}
        assert crop_ids & {"pearl_millet_bajra", "pigeonpea", "green_black_gram"}
        # High-water irrigated crop (sugarcane) must NOT appear for rainfed
        assert "sugarcane" not in crop_ids

    def test_northern_transitional_region_rainfed_kharif(self):
        rf = _make_synthetic_rainfall_fixture("Belagavi", zone_season_mm=850.0, rainy_days=62, max_dry_spell=8)
        gw = _make_synthetic_gw_fixture("Belagavi", station_count=4, gec_status="Safe", soe_pct=62.1)
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Belagavi",
            season="kharif",
            soil_type="red_loam",
            irrigation="rainfed",
            rainfall_summary_override=rf,
            groundwater_context_override=gw,
        )
        assert res["advisory_status"] == "Suitable Candidate"
        assert res["agro_climatic_zone"]["zone_id"] == "northern_transitional"
        crop_ids = {c["crop_id"] for c in res["candidates"]}
        assert "soybean" in crop_ids or "maize" in crop_ids
        assert len(res["candidates"]) <= 3

    def test_hilly_region_khanapur_rainfed_kharif(self):
        rf = _make_synthetic_rainfall_fixture("Khanapur", zone_season_mm=2800.0, rainy_days=95, max_dry_spell=5)
        gw = _make_synthetic_gw_fixture("Khanapur", station_count=3, gec_status="Safe", soe_pct=26.7)
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Khanapur",
            season="kharif",
            soil_type="lateritic",
            irrigation="rainfed",
            rainfall_summary_override=rf,
            groundwater_context_override=gw,
        )
        assert res["advisory_status"] == "Suitable Candidate"
        assert res["agro_climatic_zone"]["zone_id"] == "hilly"
        assert res["candidates"][0]["crop_id"] == "paddy"
        assert res["candidates"][0]["label"] == "Suitable Candidate"

    def test_borewell_under_semi_critical_stress_marks_moderate_high_conditional(self):
        rf = _make_synthetic_rainfall_fixture("Gokak", zone_season_mm=40.0, rainy_days=3, max_dry_spell=40)
        gw = _make_synthetic_gw_fixture("Gokak", station_count=4, trend="deepening", gec_status="Semi-Critical", soe_pct=72.6)
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Gokak",
            season="summer",
            soil_type="black",
            irrigation="borewell",
            rainfall_summary_override=rf,
            groundwater_context_override=gw,
        )
        assert res["advisory_status"] == "Conditional"
        assert len(res["candidates"]) <= 3
        for c in res["candidates"]:
            assert c["label"] == "Conditional"

    def test_canal_irrigation_allows_irrigated_summer_crops(self):
        rf = _make_synthetic_rainfall_fixture("Gokak", zone_season_mm=45.0, rainy_days=4, max_dry_spell=35)
        gw = _make_synthetic_gw_fixture("Gokak", station_count=4, gec_status="Semi-Critical", soe_pct=72.6)
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Gokak",
            season="summer",
            soil_type="black",
            irrigation="canal",
            rainfall_summary_override=rf,
            groundwater_context_override=gw,
        )
        assert res["advisory_status"] in ("Suitable Candidate", "Conditional")
        assert len(res["candidates"]) >= 1
        assert any("canal" in " ".join(c["supporting_conditions_en"]).lower() for c in res["candidates"])

    def test_rainfed_summer_returns_insufficient_data_fallback(self):
        rf = _make_synthetic_rainfall_fixture("Athani", zone_season_mm=20.0, rainy_days=2, max_dry_spell=55)
        gw = _make_synthetic_gw_fixture("Athani")
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Athani",
            season="summer",
            soil_type="black",
            irrigation="rainfed",
            rainfall_summary_override=rf,
            groundwater_context_override=gw,
        )
        assert res["advisory_status"] == "Insufficient Data"
        assert res["candidates"] == []

    def test_missing_rainfall_returns_insufficient_data(self):
        gw = _make_synthetic_gw_fixture("Belagavi")
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Belagavi",
            season="kharif",
            soil_type="red_loam",
            irrigation="rainfed",
            rainfall_summary_override={"available": False, "reason": "No rainfall data"},
            groundwater_context_override=gw,
        )
        assert res["advisory_status"] == "Insufficient Data"
        assert res["candidates"] == []

    def test_missing_soil_caps_candidates_at_conditional_and_both_unknown_insufficient(self):
        rf = _make_synthetic_rainfall_fixture("Belagavi")
        gw = _make_synthetic_gw_fixture("Belagavi")

        res_soil_unknown = evaluate_belagavi_crop_advisory(
            taluk_name="Belagavi",
            season="kharif",
            soil_type="unknown",
            irrigation="rainfed",
            rainfall_summary_override=rf,
            groundwater_context_override=gw,
        )
        assert res_soil_unknown["advisory_status"] == "Conditional"
        assert all(c["label"] == "Conditional" for c in res_soil_unknown["candidates"])

        res_both_unknown = evaluate_belagavi_crop_advisory(
            taluk_name="Belagavi",
            season="kharif",
            soil_type="unknown",
            irrigation="other_unknown",
            rainfall_summary_override=rf,
            groundwater_context_override=gw,
        )
        assert res_both_unknown["advisory_status"] == "Insufficient Data"
        assert res_both_unknown["candidates"] == []

    def test_unmapped_taluk_returns_insufficient_data_without_guessing(self):
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Kalaburagi",
            season="kharif",
            soil_type="black",
            irrigation="rainfed",
        )
        assert res["supported"] is False
        assert res["advisory_status"] == "Insufficient Data"
        assert res["candidates"] == []
        assert "kvk_disclaimer_kn" in res and len(res["kvk_disclaimer_kn"]) > 20

    def test_missing_groundwater_observations_for_borewell_moderate_crops(self):
        rf = _make_synthetic_rainfall_fixture("Kittur", zone_season_mm=700.0, rainy_days=50, max_dry_spell=10)
        gw_missing = _make_synthetic_gw_fixture("Kittur", station_count=0, trend="insufficient_data", gec_status="Unassessed", soe_pct=None)
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Kittur",
            season="summer",
            soil_type="red_loam",
            irrigation="borewell",
            rainfall_summary_override=rf,
            groundwater_context_override=gw_missing,
        )
        assert res["advisory_status"] == "Conditional"
        assert len(res["candidates"]) >= 1
        assert all(c["label"] == "Conditional" for c in res["candidates"])
        assert any("no cgwb monitoring-station" in " ".join(c["limitations_en"]).lower() for c in res["candidates"])

    def test_english_and_kannada_labels_and_no_suitability_percentage(self):
        rf = _make_synthetic_rainfall_fixture("Belagavi")
        gw = _make_synthetic_gw_fixture("Belagavi")
        res = evaluate_belagavi_crop_advisory(
            taluk_name="Belagavi",
            season="kharif",
            soil_type="red_loam",
            irrigation="rainfed",
            rainfall_summary_override=rf,
            groundwater_context_override=gw,
        )
        assert res["taluk_kn"] == "ಬೆಳಗಾವಿ"
        assert res["agro_climatic_zone"]["name_kn"]
        assert res["kvk_disclaimer_en"] and res["kvk_disclaimer_kn"]
        for c in res["candidates"]:
            assert c["crop_name_en"] and c["crop_name_kn"]
            assert c["why_suitable_en"] and c["why_suitable_kn"]
            assert c["label"] in ("Suitable Candidate", "Conditional", "Insufficient Data")
            assert "score" not in c and "percentage" not in c


class TestBelagaviAPIEndpoints:
    def setup_method(self):
        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)
        db = TestingSessionLocal()
        db.query(BelagaviRainfallObservation).delete()
        db.query(DWLRReading).delete()
        db.query(Station).delete()

        # Insert synthetic test fixture records for Belagavi API test
        db.add(Station(
            station_id="SYN_BGM_01",
            station_name="Synthetic Belagavi Test Well",
            latitude=15.85,
            longitude=74.50,
            state="Karnataka",
            district="Belagavi",
            block="Belagavi",
            well_depth_m=35.0,
            aquifer_type="Hard Rock",
        ))
        base = date(2025, 6, 1)
        for i in range(30):
            db.add(BelagaviRainfallObservation(
                station_code="SYN_RF_BGM_1",
                observation_date=base + timedelta(days=i),
                station_name="Synthetic Test Rain Gauge",
                state="Karnataka",
                district="Belagavi",
                taluk="Belagavi",
                rainfall_mm=12.5 if i % 2 == 0 else 0.0,
                units="mm",
                source="Synthetic Test Fixture",
                observation_type="observed",
                quality_flag="OBSERVED",
            ))
        db.commit()
        db.close()

    def teardown_method(self):
        app.dependency_overrides.clear()

    def test_metadata_endpoint_returns_15_taluks(self):
        resp = self.client.get("/api/belagavi/metadata")
        assert resp.status_code == 200
        data = resp.json()
        assert data["district"] == "Belagavi"
        assert len(data["taluks"]) == 15
        assert len(data["seasons"]) == 3
        assert len(data["soils"]) == 4
        assert len(data["irrigation_options"]) == 4

    def test_rainfall_endpoint_and_advisory_endpoint_work_end_to_end(self):
        rf_resp = self.client.get("/api/belagavi/rainfall/Belagavi?season=kharif&year=2025")
        assert rf_resp.status_code == 200
        rf_data = rf_resp.json()
        assert rf_data["available"] is True
        assert rf_data["seasonal_summary"]["rainy_days"] == 15

        adv_resp = self.client.get("/api/belagavi/crop-advisory?taluk=Belagavi&season=kharif&soil_type=red_loam&irrigation=rainfed&year=2025")
        assert adv_resp.status_code == 200
        adv = adv_resp.json()
        assert adv["advisory_status"] in ("Suitable Candidate", "Conditional")
        assert 1 <= len(adv["candidates"]) <= 3

    def test_unmapped_taluk_via_api_returns_insufficient_data(self):
        resp = self.client.get("/api/belagavi/crop-advisory?taluk=Mysuru&season=kharif&soil_type=black&irrigation=rainfed")
        assert resp.status_code == 200
        data = resp.json()
        assert data["supported"] is False
        assert data["advisory_status"] == "Insufficient Data"
