"""
app/services/belagavi_rainfall.py — JalDrishti Final Phase
Computes verified taluk-level rainfall analytics for Belagavi district from
genuine observed station-daily records (`belagavi_rainfall_observations`).

Scientific & Data Integrity Guarantees:
  - Excludes `SUSPECT_OUTLIER` and `MISSING` records from rainfall aggregations
    while reporting excluded counts transparently.
  - NEVER fabricates missing dates or converts NULL values to zero.
  - NEVER bridges missing date gaps when computing consecutive dry-spell length.
  - Clearly distinguishes documented CGWB long-term normals (10 pre-2017 taluks)
    from multi-year observed averages (2021–2025) and never invents normals for
    post-2017 taluks.
  - Explicitly notes coarse/taluk-station spatial scale (not farm-level gauge).
"""

import calendar
import logging
from datetime import date, timedelta
from typing import Optional

import pandas as pd
from sqlalchemy.orm import Session

from app.models.station import BelagaviRainfallObservation
from app.services.belagavi_geography import resolve_belagavi_taluk

log = logging.getLogger("jaldrishti.belagavi_rainfall")

# IMD standard threshold for a rainy day
RAINY_DAY_THRESHOLD_MM = 2.5

SEASON_MONTH_MAP = {
    "kharif": {
        "months": [6, 7, 8, 9],
        "label_en": "Kharif (Jun–Sep)",
        "label_kn": "ಮುಂಗಾರು / ಖಾರೀಫ್ (ಜೂನ್–ಸೆಪ್ಟೆಂಬರ್)",
    },
    "rabi": {
        "months": [10, 11, 12],
        "label_en": "Rabi / Post-Monsoon (Oct–Dec)",
        "label_kn": "ಹಿಂಗಾರು / ರಬಿ (ಅಕ್ಟೋಬರ್–ಡಿಸೆಂಬರ್)",
    },
    "summer": {
        "months": [3, 4, 5],
        "label_en": "Summer / Pre-Monsoon (Mar–May)",
        "label_kn": "ಬೇಸಿಗೆ / ಮುಂಗಾರು ಪೂರ್ವ (ಮಾರ್ಚ್–ಮೇ)",
    },
}


def _classify_imd_departure(pct_dev: Optional[float]) -> Optional[str]:
    if pct_dev is None:
        return None
    if pct_dev >= 20.0:
        return "Excess"
    if pct_dev >= -19.0:
        return "Normal"
    if pct_dev >= -59.0:
        return "Deficit"
    return "Scanty"


def _longest_consecutive_dry_spell(daily_df: pd.DataFrame) -> Optional[int]:
    """
    Compute the longest run of consecutive calendar days with rainfall_mm < 2.5 mm.
    Missing dates strictly break the streak (missing observations are NEVER assumed dry).
    Returns None if daily_df is empty.
    """
    if daily_df.empty:
        return None
    ordered = daily_df.sort_values("observation_date").reset_index(drop=True)
    max_streak = 0
    current_streak = 0
    prev_date: Optional[date] = None

    for _, row in ordered.iterrows():
        cur_date = row["observation_date"]
        rf = row["rainfall_mm"]
        if pd.isna(rf):
            current_streak = 0
            prev_date = None
            continue

        is_contiguous = prev_date is not None and (cur_date - prev_date) == timedelta(days=1)
        if not is_contiguous:
            current_streak = 0

        if float(rf) < RAINY_DAY_THRESHOLD_MM:
            current_streak += 1
            if current_streak > max_streak:
                max_streak = current_streak
        else:
            current_streak = 0

        prev_date = cur_date

    return int(max_streak)


def summarize_taluk_rainfall_df(
    raw_df: pd.DataFrame,
    taluk_meta: dict,
    season: str = "kharif",
    target_year: Optional[int] = None,
) -> dict:
    """
    Pure computation function operating on station-daily DataFrame for one taluk.
    Columns expected: station_code, station_name, observation_date, rainfall_mm,
    source, observation_type, quality_flag.
    """
    canonical_taluk = taluk_meta["taluk"]
    season_key = str(season or "kharif").strip().lower()
    if season_key not in SEASON_MONTH_MAP:
        season_key = "kharif"
    season_info = SEASON_MONTH_MAP[season_key]

    if raw_df is None or raw_df.empty:
        return {
            "available": False,
            "taluk": canonical_taluk,
            "season": season_key,
            "season_label_en": season_info["label_en"],
            "season_label_kn": season_info["label_kn"],
            "target_year": target_year,
            "reason": f"No observed rainfall records available in database for {canonical_taluk} taluk.",
            "documented_annual_normal_mm": taluk_meta.get("documented_annual_normal_mm"),
            "normal_source": taluk_meta.get("normal_source"),
            "observation_type": "observed",
            "spatial_scale_note": "Taluk rain-gauge station observations; does not represent farm-level micro-rainfall.",
        }

    df = raw_df.copy()
    df["observation_date"] = pd.to_datetime(df["observation_date"], errors="coerce").dt.date
    df = df[df["observation_date"].notna()].copy()

    suspect_count = int((df["quality_flag"] == "SUSPECT_OUTLIER").sum()) if "quality_flag" in df.columns else 0
    missing_flag_count = int((df["quality_flag"] == "MISSING").sum()) if "quality_flag" in df.columns else 0

    valid_df = df[
        (df["quality_flag"] == "OBSERVED" if "quality_flag" in df.columns else True)
        & df["rainfall_mm"].notna()
    ].copy()

    if valid_df.empty:
        return {
            "available": False,
            "taluk": canonical_taluk,
            "season": season_key,
            "season_label_en": season_info["label_en"],
            "season_label_kn": season_info["label_kn"],
            "target_year": target_year,
            "reason": f"All stored rainfall records for {canonical_taluk} are marked missing or suspect outliers.",
            "data_quality": {
                "raw_records": int(len(df)),
                "valid_observed_records": 0,
                "suspect_outliers_excluded": suspect_count,
                "missing_records_count": missing_flag_count,
            },
            "documented_annual_normal_mm": taluk_meta.get("documented_annual_normal_mm"),
            "normal_source": taluk_meta.get("normal_source"),
            "observation_type": "observed",
            "spatial_scale_note": "Taluk rain-gauge station observations; does not represent farm-level micro-rainfall.",
        }

    valid_df["year"] = valid_df["observation_date"].apply(lambda d: d.year)
    valid_df["month"] = valid_df["observation_date"].apply(lambda d: d.month)

    available_years = sorted(valid_df["year"].unique().tolist())
    if target_year is None or int(target_year) not in available_years:
        resolved_year = int(available_years[-1])
    else:
        resolved_year = int(target_year)

    # Aggregate valid station-daily records to taluk-daily mean across reporting stations
    daily_taluk = (
        valid_df.groupby(["observation_date", "year", "month"], as_index=False)
        .agg(
            rainfall_mm=("rainfall_mm", "mean"),
            reporting_stations=("station_code", "nunique"),
            max_station_mm=("rainfall_mm", "max"),
        )
        .sort_values("observation_date")
        .reset_index(drop=True)
    )
    daily_taluk["rainfall_mm"] = daily_taluk["rainfall_mm"].round(2)

    yr_daily = daily_taluk[daily_taluk["year"] == resolved_year].copy()

    # Monthly totals for target year
    monthly_totals = []
    for m in range(1, 13):
        m_df = yr_daily[yr_daily["month"] == m]
        expected_days = calendar.monthrange(resolved_year, m)[1]
        obs_days = int(len(m_df))
        monthly_totals.append({
            "month": m,
            "month_name": calendar.month_abbr[m],
            "total_mm": round(float(m_df["rainfall_mm"].sum()), 1) if obs_days > 0 else None,
            "rainy_days": int((m_df["rainfall_mm"] >= RAINY_DAY_THRESHOLD_MM).sum()) if obs_days > 0 else None,
            "observed_days": obs_days,
            "expected_days": expected_days,
            "is_complete_month": obs_days == expected_days,
        })

    # Annual summary
    annual_observed_days = int(len(yr_daily))
    expected_year_days = 366 if calendar.isleap(resolved_year) else 365
    annual_total_mm = round(float(yr_daily["rainfall_mm"].sum()), 1) if annual_observed_days > 0 else None
    annual_rainy_days = int((yr_daily["rainfall_mm"] >= RAINY_DAY_THRESHOLD_MM).sum()) if annual_observed_days > 0 else None

    # Seasonal summaries across all years (to get 5-year observed baseline) and target year
    season_months = season_info["months"]
    expected_season_days = sum(calendar.monthrange(resolved_year, m)[1] for m in season_months)
    yr_season_df = yr_daily[yr_daily["month"].isin(season_months)].copy()
    season_obs_days = int(len(yr_season_df))
    season_total_mm = round(float(yr_season_df["rainfall_mm"].sum()), 1) if season_obs_days > 0 else None
    season_rainy_days = int((yr_season_df["rainfall_mm"] >= RAINY_DAY_THRESHOLD_MM).sum()) if season_obs_days > 0 else None
    season_max_dry_spell = _longest_consecutive_dry_spell(yr_season_df) if season_obs_days > 0 else None
    is_season_complete = season_obs_days == expected_season_days

    # Compute 2021-2025 (or all available complete/observed years) observed baseline
    multi_year_season_totals = []
    for y in available_years:
        sub = daily_taluk[(daily_taluk["year"] == y) & (daily_taluk["month"].isin(season_months))]
        exp_d = sum(calendar.monthrange(y, m)[1] for m in season_months)
        if len(sub) >= int(0.8 * exp_d):  # only include years with >=80% daily coverage in baseline
            multi_year_season_totals.append((y, round(float(sub["rainfall_mm"].sum()), 1)))

    observed_multi_year_seasonal_mean_mm = (
        round(sum(v for _, v in multi_year_season_totals) / len(multi_year_season_totals), 1)
        if multi_year_season_totals
        else None
    )

    multi_year_annual_totals = []
    for y in available_years:
        sub = daily_taluk[daily_taluk["year"] == y]
        exp_d = 366 if calendar.isleap(y) else 365
        if len(sub) >= int(0.8 * exp_d):
            multi_year_annual_totals.append((y, round(float(sub["rainfall_mm"].sum()), 1)))

    observed_multi_year_annual_mean_mm = (
        round(sum(v for _, v in multi_year_annual_totals) / len(multi_year_annual_totals), 1)
        if multi_year_annual_totals
        else None
    )

    # All 3 seasonal summaries for target year
    all_seasons_summary = {}
    for sk, smeta in SEASON_MONTH_MAP.items():
        s_df = yr_daily[yr_daily["month"].isin(smeta["months"])]
        s_exp = sum(calendar.monthrange(resolved_year, m)[1] for m in smeta["months"])
        s_obs = int(len(s_df))
        all_seasons_summary[sk] = {
            "label_en": smeta["label_en"],
            "label_kn": smeta["label_kn"],
            "total_mm": round(float(s_df["rainfall_mm"].sum()), 1) if s_obs > 0 else None,
            "rainy_days": int((s_df["rainfall_mm"] >= RAINY_DAY_THRESHOLD_MM).sum()) if s_obs > 0 else None,
            "max_dry_spell_days": _longest_consecutive_dry_spell(s_df) if s_obs > 0 else None,
            "observed_days": s_obs,
            "expected_days": s_exp,
            "is_complete": s_obs == s_exp,
        }

    # Documented normal comparison (Annual CGWB normal where published)
    doc_normal = taluk_meta.get("documented_annual_normal_mm")
    annual_dev_vs_doc_pct = None
    annual_status_vs_doc = None
    if doc_normal and doc_normal > 0 and annual_total_mm is not None and annual_observed_days >= int(0.8 * expected_year_days):
        annual_dev_vs_doc_pct = round(((annual_total_mm - doc_normal) / doc_normal) * 100.0, 1)
        annual_status_vs_doc = _classify_imd_departure(annual_dev_vs_doc_pct)

    seasonal_dev_vs_obs_baseline_pct = None
    seasonal_status_vs_obs_baseline = None
    if observed_multi_year_seasonal_mean_mm and observed_multi_year_seasonal_mean_mm > 0 and season_total_mm is not None and season_obs_days >= int(0.8 * expected_season_days):
        seasonal_dev_vs_obs_baseline_pct = round(
            ((season_total_mm - observed_multi_year_seasonal_mean_mm) / observed_multi_year_seasonal_mean_mm) * 100.0,
            1,
        )
        seasonal_status_vs_obs_baseline = _classify_imd_departure(seasonal_dev_vs_obs_baseline_pct)

    # Recent daily observations (last 14 days of target season, or target year if season empty)
    sample_daily_src = yr_season_df if not yr_season_df.empty else yr_daily
    recent_daily = [
        {
            "date": str(r["observation_date"]),
            "rainfall_mm": float(r["rainfall_mm"]),
            "reporting_stations": int(r["reporting_stations"]),
        }
        for _, r in sample_daily_src.tail(14).iterrows()
    ]
    latest_row = daily_taluk.iloc[-1]

    stations_list = sorted(valid_df["station_name"].dropna().unique().tolist()) if "station_name" in valid_df.columns else []
    sources_list = sorted(valid_df["source"].dropna().unique().tolist()) if "source" in valid_df.columns else []

    return {
        "available": True,
        "taluk": canonical_taluk,
        "season": season_key,
        "season_label_en": season_info["label_en"],
        "season_label_kn": season_info["label_kn"],
        "target_year": resolved_year,
        "available_years": available_years,
        "observation_type": "observed",
        "units": "mm",
        "source": sources_list[0] if sources_list else "NWDP (Ministry of Jal Shakti) / Karnataka SW SF - Manual Daily",
        "date_coverage": {
            "min_date": str(daily_taluk["observation_date"].min()),
            "max_date": str(daily_taluk["observation_date"].max()),
        },
        "station_coverage": {
            "station_count": int(valid_df["station_code"].nunique()),
            "sample_stations": stations_list[:10],
        },
        "latest_daily": {
            "date": str(latest_row["observation_date"]),
            "rainfall_mm": float(latest_row["rainfall_mm"]),
            "reporting_stations": int(latest_row["reporting_stations"]),
        },
        "seasonal_summary": {
            "total_mm": season_total_mm,
            "rainy_days": season_rainy_days,
            "rainy_day_threshold_mm": RAINY_DAY_THRESHOLD_MM,
            "max_consecutive_dry_spell_days": season_max_dry_spell,
            "observed_days": season_obs_days,
            "expected_days": expected_season_days,
            "is_complete_season": is_season_complete,
            "observed_multi_year_seasonal_mean_mm": observed_multi_year_seasonal_mean_mm,
            "observed_baseline_years": [y for y, _ in multi_year_season_totals],
            "deviation_vs_observed_baseline_pct": seasonal_dev_vs_obs_baseline_pct,
            "status_vs_observed_baseline": seasonal_status_vs_obs_baseline,
            "baseline_note": (
                f"Compared against {len(multi_year_season_totals)}-year observed gauge mean ({available_years[0]}–{available_years[-1]}); "
                "not a 30-year official IMD seasonal normal."
                if multi_year_season_totals
                else "Insufficient multi-year coverage for seasonal baseline comparison."
            ),
        },
        "annual_summary": {
            "total_mm": annual_total_mm,
            "rainy_days": annual_rainy_days,
            "observed_days": annual_observed_days,
            "expected_days": expected_year_days,
            "is_complete_year": annual_observed_days == expected_year_days,
            "documented_annual_normal_mm": doc_normal,
            "normal_source": taluk_meta.get("normal_source"),
            "deviation_vs_documented_normal_pct": annual_dev_vs_doc_pct,
            "status_vs_documented_normal": annual_status_vs_doc,
            "observed_multi_year_annual_mean_mm": observed_multi_year_annual_mean_mm,
        },
        "all_seasons_summary": all_seasons_summary,
        "monthly_totals": monthly_totals,
        "recent_daily_observations": recent_daily,
        "data_quality": {
            "raw_records": int(len(df)),
            "valid_observed_records": int(len(valid_df)),
            "suspect_outliers_excluded": suspect_count,
            "missing_records_count": missing_flag_count,
            "missing_handling_policy": "Missing dates and NULL readings are excluded, never converted to zero.",
        },
        "spatial_scale_note": (
            f"Aggregated from {int(valid_df['station_code'].nunique())} rain-gauge station(s) in {canonical_taluk} taluk. "
            "Represents taluk-level gauge conditions, not field-specific micro-rainfall."
        ),
    }


def get_belagavi_taluk_rainfall(
    taluk_name: str,
    db: Session,
    season: str = "kharif",
    target_year: Optional[int] = None,
) -> dict:
    """Fetch observed Belagavi rainfall records for a validated taluk and compute analytics."""
    taluk_meta = resolve_belagavi_taluk(taluk_name)
    if not taluk_meta:
        return {
            "available": False,
            "taluk": taluk_name,
            "reason": f"'{taluk_name}' is not a validated taluk in Belagavi district.",
            "observation_type": "observed",
        }

    rows = (
        db.query(BelagaviRainfallObservation)
        .filter(BelagaviRainfallObservation.taluk == taluk_meta["taluk"])
        .order_by(BelagaviRainfallObservation.observation_date)
        .all()
    )

    if not rows:
        return summarize_taluk_rainfall_df(pd.DataFrame(), taluk_meta, season=season, target_year=target_year)

    df = pd.DataFrame([{
        "station_code": r.station_code,
        "station_name": r.station_name,
        "observation_date": r.observation_date,
        "rainfall_mm": r.rainfall_mm,
        "source": r.source,
        "observation_type": r.observation_type,
        "quality_flag": r.quality_flag,
    } for r in rows])

    return summarize_taluk_rainfall_df(df, taluk_meta, season=season, target_year=target_year)
