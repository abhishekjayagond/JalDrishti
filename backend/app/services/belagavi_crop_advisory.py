"""
app/services/belagavi_crop_advisory.py — JalDrishti Final Phase
Transparent, rule-based Crop and Water Advisory Engine restricted strictly to
Belagavi district (Karnataka).

Authoritative Agricultural Sources:
  - KLE Krishi Vigyan Kendra (ICAR-KLE KVK), Mattikoppa (Belagavi-II)
  - ICAR-BIRDS Krishi Vigyan Kendra, Tukkanatti (Gokak, Belagavi-I)
  - University of Agricultural Sciences (UAS), Dharwad — Package of Practices (PoP)
  - ICAR-CRIDA District Agriculture Contingency Plan — Belagavi District

Scientific & Groundwater Safety Guardrails:
  - No ML black-box crop yield/suitability percentages.
  - Only explicit rule labels: "Suitable Candidate", "Conditional", "Insufficient Data".
  - Monitoring station groundwater depth is NOT treated as an individual farm
    borewell level or guaranteed pumping yield.
  - Never classifies an administrative unit from a single station prediction.
  - Advises mandatory verification with local KVK / Raita Samparka Kendra before planting.
"""

import logging
from typing import Optional

import numpy as np
import pandas as pd
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.station import DWLRReading, Station
from app.services.assessment_unit import evaluate_block_administrative_unit
from app.services.assessment_unit_registry import build_canonical_id
from app.services.belagavi_geography import (
    BELAGAVI_TALUKS,
    list_belagavi_taluks,
    resolve_belagavi_taluk,
)
from app.services.belagavi_rainfall import get_belagavi_taluk_rainfall

log = logging.getLogger("jaldrishti.belagavi_crop_advisory")

VALID_SEASONS = ("kharif", "rabi", "summer")
VALID_SOILS = ("black", "red_loam", "lateritic", "unknown")
VALID_IRRIGATION = ("rainfed", "borewell", "canal", "other_unknown")

SOIL_OPTIONS = [
    {"id": "black", "label_en": "Medium / Deep Black Soil", "label_kn": "ಮಧ್ಯಮ / ಆಳವಾದ ಕಪ್ಪು ಮಣ್ಣು"},
    {"id": "red_loam", "label_en": "Red Sandy / Loamy Soil", "label_kn": "ಕೆಂಪು ಮರಳು / ಗೋಡು ಮಣ್ಣು"},
    {"id": "lateritic", "label_en": "Lateritic Soil (Hilly / Ghat Tract)", "label_kn": "ಲ್ಯಾಟರೈಟ್ / ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು"},
    {"id": "unknown", "label_en": "Unknown / Not Tested", "label_kn": "ತಿಳಿದಿಲ್ಲ / ಪರೀಕ್ಷಿಸಿಲ್ಲ"},
]

IRRIGATION_OPTIONS = [
    {"id": "rainfed", "label_en": "Rainfed Only", "label_kn": "ಮಳೆಯಾಶ್ರಿತ (ನೀರಾವರಿ ಇಲ್ಲ)"},
    {"id": "borewell", "label_en": "Borewell / Open Well", "label_kn": "ಕೊಳವೆಬಾವಿ / ತೆರೆದ ಬಾವಿ"},
    {"id": "canal", "label_en": "Canal / Surface Irrigation", "label_kn": "ಕಾಲುವೆ / ಮೇಲ್ಮೈ ನೀರಾವರಿ"},
    {"id": "other_unknown", "label_en": "Other / Unknown", "label_kn": "ಇತರೆ / ತಿಳಿದಿಲ್ಲ"},
]

SEASON_OPTIONS = [
    {"id": "kharif", "label_en": "Kharif (Jun–Sep)", "label_kn": "ಮುಂಗಾರು / ಖಾರೀಫ್ (ಜೂನ್–ಸೆಪ್ಟೆಂಬರ್)"},
    {"id": "rabi", "label_en": "Rabi (Oct–Feb)", "label_kn": "ಹಿಂಗಾರು / ರಬಿ (ಅಕ್ಟೋಬರ್–ಫೆಬ್ರವರಿ)"},
    {"id": "summer", "label_en": "Summer (Mar–May)", "label_kn": "ಬೇಸಿಗೆ (ಮಾರ್ಚ್–ಮೇ)"},
]

# ── Belagavi Authoritative Crop Catalogue ─────────────────────────────────────
CROP_CATALOGUE: list[dict] = [
    {
        "crop_id": "paddy",
        "crop_name_en": "Paddy (Rice)",
        "crop_name_kn": "ಭತ್ತ",
        "zones": ["hilly", "northern_transitional"],
        "primary_zones": ["hilly"],
        "zone_priority": {"hilly": 1, "northern_transitional": 5},
        "seasons": ["kharif", "summer"],
        "suitable_soils": ["lateritic", "red_loam"],
        "conditional_soils": ["black"],
        "irrigation_mode": "zone_dependent",  # rainfed_viable in hilly kharif; irrigation_required in summer / transitional
        "water_demand_level": "high",
        "water_demand_en": "High water requirement; drill-sown or transplanted under heavy Hilly Zone monsoon, or assured canal irrigation in Summer.",
        "water_demand_kn": "ಹೆಚ್ಚಿನ ನೀರಿನ ಬೇಡಿಕೆ; ಮಲೆನಾಡು ವಲಯದ ಮುಂಗಾರು ಮಳೆಯಲ್ಲಿ ನೇರ ಬಿತ್ತನೆ ಅಥವಾ ನಾಟಿ ಪದ್ಧತಿಗೆ ಸೂಕ್ತ, ಬೇಸಿಗೆಯಲ್ಲಿ ಖಚಿತ ಕಾಲುವೆ ನೀರಾವರಿ ಅಗತ್ಯ.",
        "unsuitable_conditions_en": "Unsuitable in rainfed Northern Dry Zone, drought-stressed Kharif without nursery/supplemental water, or borewell-irrigated Summer under groundwater stress.",
        "unsuitable_conditions_kn": "ಮಳೆಯಾಶ್ರಿತ ಉತ್ತರ ಒಣ ವಲಯ, ಮಳೆ ಕೊರತೆ ಇರುವ ಮುಂಗಾರು ಅಥವಾ ಅಂತರ್ಜಲ ಒತ್ತಡವಿರುವ ಬೇಸಿಗೆ ಕೊಳವೆಬಾವಿ ನೀರಾವರಿಗೆ ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "KLE KVK Mattikoppa & UAS Dharwad Package of Practices (Hilly Zone 9 / Zone 8)",
    },
    {
        "crop_id": "finger_millet_ragi",
        "crop_name_en": "Finger Millet (Ragi)",
        "crop_name_kn": "ರಾಗಿ",
        "zones": ["hilly", "northern_transitional"],
        "primary_zones": ["hilly"],
        "seasons": ["kharif"],
        "suitable_soils": ["lateritic", "red_loam"],
        "conditional_soils": ["black"],
        "irrigation_mode": "rainfed_viable",
        "water_demand_level": "low",
        "water_demand_en": "Low to moderate water demand; hardy rainfed crop on well-drained upland red and lateritic soils.",
        "water_demand_kn": "ಕಡಿಮೆ-ಮಧ್ಯಮ ನೀರಿನ ಬೇಡಿಕೆ; ನೀರು ಬಸಿದುಹೋಗುವ ಕೆಂಪು ಮತ್ತು ಲ್ಯಾಟರೈಟ್ ಮಣ್ಣಿನಲ್ಲಿ ಮಳೆಯಾಶ್ರಿತವಾಗಿ ಬೆಳೆಯಲು ಸೂಕ್ತ.",
        "unsuitable_conditions_en": "Unsuitable in waterlogged heavy clay depressions without surface drainage.",
        "unsuitable_conditions_kn": "ನೀರು ನಿಲ್ಲುವ ಭಾರೀ ಕಪ್ಪು ಮಣ್ಣಿನ ತಗ್ಗು ಪ್ರದೇಶಗಳಿಗೆ ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "KLE KVK Mattikoppa & ICAR-CRIDA Belagavi Contingency Plan",
    },
    {
        "crop_id": "soybean",
        "crop_name_en": "Soybean",
        "crop_name_kn": "ಸೋಯಾಬೀನ್",
        "zones": ["northern_transitional", "hilly"],
        "primary_zones": ["northern_transitional"],
        "zone_priority": {"northern_transitional": 1, "hilly": 5},
        "seasons": ["kharif"],
        "suitable_soils": ["red_loam", "black"],
        "conditional_soils": ["lateritic"],
        "irrigation_mode": "rainfed_viable",
        "water_demand_level": "moderate",
        "water_demand_en": "Moderate water demand; performs well under bimodal Northern Transitional Zone Kharif rainfall with good surface drainage.",
        "water_demand_kn": "ಮಧ್ಯಮ ನೀರಿನ ಬೇಡಿಕೆ; ಉತ್ತರ ಸಂಕ್ರಮಣ ವಲಯದ ಮುಂಗಾರು ಮಳೆ ಮತ್ತು ಉತ್ತಮ ಬಸಿದುಹೋಗುವ ವ್ಯವಸ್ಥೆಯಿರುವ ಮಣ್ಣಿನಲ್ಲಿ ಉತ್ತಮವಾಗಿ ಬೆಳೆಯುತ್ತದೆ.",
        "unsuitable_conditions_en": "Sensitive to prolonged dry spells (>20 days) at pod-filling and to waterlogging in poorly drained black soils.",
        "unsuitable_conditions_kn": "ಕಾಯಿ ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ ದೀರ್ಘ ಒಣ ಹವೆ (>20 ದಿನ) ಅಥವಾ ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ ನೀರು ನಿಲ್ಲುವಿಕೆಯಿಂದ ಇಳುವರಿ ಕುಸಿಯುತ್ತದೆ.",
        "source_reference": "KLE KVK Mattikoppa & ICAR-CRIDA District Contingency Plan (Belagavi)",
    },
    {
        "crop_id": "maize",
        "crop_name_en": "Maize",
        "crop_name_kn": "ಮೆಕ್ಕೆಜೋಳ",
        "zones": ["northern_transitional", "northern_dry"],
        "primary_zones": ["northern_transitional"],
        "zone_priority": {"northern_transitional": 2, "northern_dry": 4},
        "seasons": ["kharif", "rabi", "summer"],
        "suitable_soils": ["red_loam", "black"],
        "conditional_soils": [],
        "irrigation_mode": "protective_recommended",  # rainfed_viable in Zone 8 Kharif, irrigation_required in Rabi/Summer or Dry Zone
        "water_demand_level": "moderate",
        "water_demand_en": "Moderate water demand; critical sensitivity to moisture stress at tasseling and silking stages (UAS Dharwad PoP).",
        "water_demand_kn": "ಮಧ್ಯಮ ನೀರಿನ ಬೇಡಿಕೆ; ಗೊಂಡೆ ಮತ್ತು ತೆನೆ ಬರುವ ಹಂತದಲ್ಲಿ ನೀರಿನ ಕೊರತೆಗೆ ಹೆಚ್ಚು ಸಂವೇದನಾಶೀಲ (UAS ಧಾರವಾಡ PoP).",
        "unsuitable_conditions_en": "Unsuitable under rainfed Summer or severely deficit rainfed Northern Dry Zone conditions without protective irrigation; sensitive to waterlogging.",
        "unsuitable_conditions_kn": "ನೀರಾವರಿ ಇಲ್ಲದೆ ಬೇಸಿಗೆಯಲ್ಲಿ ಅಥವಾ ಮಳೆ ಕೊರತೆಯಿರುವ ಒಣ ಪ್ರದೇಶದಲ್ಲಿ ಮಳೆಯಾಶ್ರಿತವಾಗಿ ಬೆಳೆಯಲು ಸೂಕ್ತವಲ್ಲ; ನೀರು ನಿಲ್ಲುವ ಮಣ್ಣು ಒಳ್ಳೆಯದಲ್ಲ.",
        "source_reference": "KLE KVK Mattikoppa & UAS Dharwad Package of Practices",
    },
    {
        "crop_id": "groundnut",
        "crop_name_en": "Groundnut",
        "crop_name_kn": "ಶೇಂಗಾ (ನೆಲಗಡಲೆ)",
        "zones": ["northern_transitional", "northern_dry"],
        "primary_zones": ["northern_transitional", "northern_dry"],
        "seasons": ["kharif", "summer"],
        "suitable_soils": ["red_loam"],
        "conditional_soils": ["black", "lateritic"],
        "irrigation_mode": "season_dependent",  # rainfed_viable in Kharif, irrigation_required in Summer
        "water_demand_level": "moderate",
        "water_demand_en": "Low to moderate water demand; critical moisture required at flowering and pegging stages. Summer crop strictly needs assured irrigation.",
        "water_demand_kn": "ಕಡಿಮೆ-ಮಧ್ಯಮ ನೀರಿನ ಬೇಡಿಕೆ; ಹೂ ಬಿಡುವ ಮತ್ತು ಕಾಯಿ ಇಳಿಯುವ ಹಂತದಲ್ಲಿ ತೇವಾಂಶ ಅಗತ್ಯ. ಬೇಸಿಗೆ ಬೆಳೆಗೆ ನೀರಾವರಿ ಕಡ್ಡಾಯ.",
        "unsuitable_conditions_en": "Heavy sticky black clay hinders peg penetration and pod harvest; unsuitable rainfed in Summer.",
        "unsuitable_conditions_kn": "ಭಾರೀ ಅಂಟು ಕಪ್ಪು ಮಣ್ಣು ಕಾಯಿ ಕಟ್ಟಲು ತೊಂದರೆ ನೀಡುತ್ತದೆ; ನೀರಾವರಿ ಇಲ್ಲದೆ ಬೇಸಿಗೆಯಲ್ಲಿ ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "KLE KVK Mattikoppa & UAS Dharwad Package of Practices",
    },
    {
        "crop_id": "green_black_gram",
        "crop_name_en": "Green Gram / Black Gram",
        "crop_name_kn": "ಹೆಸರು / ಉದ್ದು",
        "zones": ["northern_transitional", "northern_dry"],
        "primary_zones": ["northern_transitional"],
        "seasons": ["kharif"],
        "suitable_soils": ["red_loam", "black"],
        "conditional_soils": [],
        "irrigation_mode": "rainfed_viable",
        "water_demand_level": "low",
        "water_demand_en": "Low water demand; short-duration rainfed pulse suited for Kharif intercropping and delayed-monsoon contingency in Zone 8/Zone 3.",
        "water_demand_kn": "ಕಡಿಮೆ ನೀರಿನ ಬೇಡಿಕೆ; ಅಲ್ಪಾವಧಿ ಮಳೆಯಾಶ್ರಿತ ದ್ವಿದಳ ಧಾನ್ಯವಾಗಿದ್ದು ಅಂತರಬೆಳೆ ಮತ್ತು ತಡವಾದ ಮುಂಗಾರಿಗೆ ಸೂಕ್ತ.",
        "unsuitable_conditions_en": "Unsuitable in waterlogged fields or heavy continuous rainfall zones (e.g., Hilly Zone peak monsoon).",
        "unsuitable_conditions_kn": "ನೀರು ನಿಲ್ಲುವ ಭೂಮಿ ಅಥವಾ ಅತಿ ಹೆಚ್ಚು ನಿರಂತರ ಮಳೆ ಬೀಳುವ ಮಲೆನಾಡು ಪ್ರದೇಶಗಳಿಗೆ ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "KLE KVK Mattikoppa & ICAR-CRIDA Belagavi Plan",
    },
    {
        "crop_id": "pigeonpea",
        "crop_name_en": "Pigeonpea (Tur / Red Gram)",
        "crop_name_kn": "ತೊಗರಿ",
        "zones": ["northern_dry", "northern_transitional"],
        "primary_zones": ["northern_dry"],
        "zone_priority": {"northern_dry": 1, "northern_transitional": 4},
        "seasons": ["kharif"],
        "suitable_soils": ["black", "red_loam"],
        "conditional_soils": [],
        "irrigation_mode": "rainfed_viable",
        "water_demand_level": "low",
        "water_demand_en": "Low water demand; deep-rooted drought-hardy pulse suited to rainfed Northern Dry and Transitional soils.",
        "water_demand_kn": "ಕಡಿಮೆ ನೀರಿನ ಬೇಡಿಕೆ; ಆಳವಾದ ಬೇರುಗಳನ್ನು ಹೊಂದಿರುವ ಬರ-ಸಹಿಷ್ಣು ಬೆಳೆಯಾಗಿದ್ದು ಒಣ ಮತ್ತು ಸಂಕ್ರಮಣ ವಲಯಕ್ಕೆ ಸೂಕ್ತ.",
        "unsuitable_conditions_en": "Unsuitable in poorly drained waterlogged patches or heavy rainfall Hilly Zone.",
        "unsuitable_conditions_kn": "ನೀರು ನಿಲ್ಲುವ ತೇವಭೂಮಿ ಅಥವಾ ಭಾರಿ ಮಳೆಯ ಮಲೆನಾಡು ಪ್ರದೇಶಕ್ಕೆ ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "ICAR-BIRDS KVK Tukkanatti (Gokak) & ICAR-CRIDA Belagavi Plan",
    },
    {
        "crop_id": "pearl_millet_bajra",
        "crop_name_en": "Pearl Millet (Bajra)",
        "crop_name_kn": "ಸಜ್ಜೆ",
        "zones": ["northern_dry"],
        "primary_zones": ["northern_dry"],
        "seasons": ["kharif"],
        "suitable_soils": ["red_loam", "black"],
        "conditional_soils": [],
        "irrigation_mode": "rainfed_viable",
        "water_demand_level": "low",
        "water_demand_en": "Low water demand; highly drought-tolerant dryland cereal recommended for low-rainfall Zone 3 taluks and delayed Kharif.",
        "water_demand_kn": "ಕಡಿಮೆ ನೀರಿನ ಬೇಡಿಕೆ; ಕಡಿಮೆ ಮಳೆಯ ಉತ್ತರ ಒಣ ವಲಯ ಮತ್ತು ತಡವಾದ ಮುಂಗಾರು ಬಿತ್ತನೆಗೆ ಅತ್ಯಂತ ಸೂಕ್ತ ಬರ-ಸಹಿಷ್ಣು ಬೆಳೆ.",
        "unsuitable_conditions_en": "Unsuitable in high-rainfall Hilly Zone or waterlogged heavy clay tracts.",
        "unsuitable_conditions_kn": "ಹೆಚ್ಚು ಮಳೆ ಬೀಳುವ ಮಲೆನಾಡು ಪ್ರದೇಶ ಮತ್ತು ನೀರು ನಿಲ್ಲುವ ಜಾಗಗಳಿಗೆ ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "ICAR-BIRDS KVK Tukkanatti & ICAR-CRIDA Belagavi Plan",
    },
    {
        "crop_id": "rabi_sorghum",
        "crop_name_en": "Rabi Sorghum (Jowar)",
        "crop_name_kn": "ಹಿಂಗಾರಿ ಜೋಳ",
        "zones": ["northern_dry", "northern_transitional"],
        "primary_zones": ["northern_dry", "northern_transitional"],
        "seasons": ["rabi"],
        "suitable_soils": ["black"],
        "conditional_soils": ["red_loam"],
        "irrigation_mode": "rainfed_viable",
        "water_demand_level": "low",
        "water_demand_en": "Low water demand; flagship Rabi dryland cereal grown on conserved residual soil moisture in deep/medium black soils (KLE KVK / ICAR-CRIDA).",
        "water_demand_kn": "ಕಡಿಮೆ ನೀರಿನ ಬೇಡಿಕೆ; ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ ಉಳಿದ ತೇವಾಂಶದ ಆಧಾರದ ಮೇಲೆ ಬೆಳೆಯುವ ಪ್ರಮುಖ ಹಿಂಗಾರಿ ಬೆಳೆ.",
        "unsuitable_conditions_en": "Poor performance on shallow light sandy soils without protective irrigation if post-monsoon rains fail.",
        "unsuitable_conditions_kn": "ಹಿಂಗಾರು ಮಳೆ ವಿಫಲವಾದಾಗ ತೆಳುವಾದ ಕೆಂಪು ಮರಳು ಮಣ್ಣಿನಲ್ಲಿ ನೀರಾವರಿ ಇಲ್ಲದೆ ಉತ್ತಮ ಇಳುವರಿ ಬರುವುದಿಲ್ಲ.",
        "source_reference": "KLE KVK Mattikoppa, KVK Tukkanatti & UAS Dharwad PoP",
    },
    {
        "crop_id": "bengal_gram",
        "crop_name_en": "Bengal Gram (Chickpea)",
        "crop_name_kn": "ಕಡಲೆ",
        "zones": ["northern_dry", "northern_transitional", "hilly"],
        "primary_zones": ["northern_dry", "northern_transitional"],
        "seasons": ["rabi"],
        "suitable_soils": ["black", "red_loam"],
        "conditional_soils": ["lateritic"],
        "irrigation_mode": "rainfed_viable",
        "water_demand_level": "low",
        "water_demand_en": "Low water demand; short-duration Rabi pulse well-adapted to conserved post-monsoon soil moisture (KLE KVK / UAS Dharwad).",
        "water_demand_kn": "ಕಡಿಮೆ ನೀರಿನ ಬೇಡಿಕೆ; ಮಳೆಗಾಲದ ನಂತರದ ಮಣ್ಣಿನ ತೇವಾಂಶದಲ್ಲಿ ಬೆಳೆಯಲು ಸೂಕ್ತವಾದ ಅಲ್ಪಾವಧಿ ಹಿಂಗಾರಿ ಬೆಳೆ.",
        "unsuitable_conditions_en": "Susceptible to wilt and root rot under excess irrigation or poor surface drainage.",
        "unsuitable_conditions_kn": "ಹೆಚ್ಚು ನೀರು ನಿಲ್ಲುವಿಕೆಯಿಂದ ಸೊರಗು ರೋಗ ಮತ್ತು ಬೇರು ಕೊಳೆ ರೋಗ ಬರುವ ಸಾಧ್ಯತೆ ಇರುತ್ತದೆ.",
        "source_reference": "KLE KVK Mattikoppa & UAS Dharwad Package of Practices",
    },
    {
        "crop_id": "safflower",
        "crop_name_en": "Safflower",
        "crop_name_kn": "ಕುಸುಬೆ",
        "zones": ["northern_dry"],
        "primary_zones": ["northern_dry"],
        "seasons": ["rabi"],
        "suitable_soils": ["black"],
        "conditional_soils": ["red_loam"],
        "irrigation_mode": "rainfed_viable",
        "water_demand_level": "low",
        "water_demand_en": "Low water demand; deep-rooted drought-tolerant Rabi oilseed suited to medium-deep black soils in dry taluks.",
        "water_demand_kn": "ಕಡಿಮೆ ನೀರಿನ ಬೇಡಿಕೆ; ಒಣ ತಾಲ್ಲೂಕುಗಳ ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ ಬರ ತಡೆದುಕೊಂಡು ಬೆಳೆಯುವ ಎಣ್ಣೆಕಾಳು ಬೆಳೆ.",
        "unsuitable_conditions_en": "Unsuitable in heavy moisture/waterlogged soils or humid hilly tracts.",
        "unsuitable_conditions_kn": "ನೀರು ನಿಲ್ಲುವ ತೇವಭೂಮಿ ಅಥವಾ ಮಲೆನಾಡಿನ ಆರ್ದ್ರ ಪ್ರದೇಶಗಳಿಗೆ ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "ICAR-BIRDS KVK Tukkanatti & ICAR-CRIDA Belagavi Plan",
    },
    {
        "crop_id": "wheat",
        "crop_name_en": "Wheat (Dicocum / Bread Wheat)",
        "crop_name_kn": "ಗೋಧಿ (ಜವೆ ಗೋಧಿ)",
        "zones": ["northern_transitional", "northern_dry"],
        "primary_zones": ["northern_transitional"],
        "seasons": ["rabi"],
        "suitable_soils": ["black", "red_loam"],
        "conditional_soils": [],
        "irrigation_mode": "protective_recommended",
        "water_demand_level": "moderate",
        "water_demand_en": "Moderate water demand; requires protective irrigation at crown-root initiation, flowering, and grain-filling stages (UAS Dharwad PoP).",
        "water_demand_kn": "ಮಧ್ಯಮ ನೀರಿನ ಬೇಡಿಕೆ; ಬೇರು ಬರುವ, ಹೂ ಬಿಡುವ ಮತ್ತು ಕಾಳು ಕಟ್ಟುವ ಹಂತಗಳಲ್ಲಿ ರಕ್ಷಣಾತ್ಮಕ ನೀರಾವರಿ ಅಗತ್ಯ.",
        "unsuitable_conditions_en": "Rainfed Dicocum/wheat fails if post-monsoon black soil moisture is depleted or winter temperatures are abnormally high.",
        "unsuitable_conditions_kn": "ಹಿಂಗಾರು ಮಣ್ಣಿನ ತೇವಾಂಶ ಕಡಿಮೆಯಾದರೆ ಮಳೆಯಾಶ್ರಿತ ಗೋಧಿ ಬೆಳೆಗೆ ಹಾನಿಯಾಗುತ್ತದೆ.",
        "source_reference": "KLE KVK Mattikoppa & UAS Dharwad Package of Practices",
    },
    {
        "crop_id": "cowpea_horsegram",
        "crop_name_en": "Cowpea / Horsegram (Residual Pulse)",
        "crop_name_kn": "ಅಲಸಂದೆ / ಹುರುಳಿ",
        "zones": ["hilly", "northern_transitional", "northern_dry"],
        "primary_zones": ["hilly"],
        "seasons": ["rabi", "kharif"],
        "suitable_soils": ["lateritic", "red_loam"],
        "conditional_soils": ["black"],
        "irrigation_mode": "rainfed_viable",
        "water_demand_level": "low",
        "water_demand_en": "Low water demand; short-duration hardy pulse suited to post-paddy residual moisture in Khanapur/Hilly Zone and contingency sowing.",
        "water_demand_kn": "ಕಡಿಮೆ ನೀರಿನ ಬೇಡಿಕೆ; ಖಾನಾಪುರ ಭತ್ತದ ಕೊಯ್ಲಿನ ನಂತರ ಉಳಿದ ತೇವಾಂಶದಲ್ಲಿ ಅಥವಾ ಮಳೆ ತಡವಾದಾಗ ಬೆಳೆಯಲು ಸೂಕ್ತ.",
        "unsuitable_conditions_en": "Sensitive to severe waterlogging during early seedling emergence.",
        "unsuitable_conditions_kn": "ಮೊಳಕೆ ಹಂತದಲ್ಲಿ ಅತಿಯಾದ ನೀರು ನಿಲ್ಲುವಿಕೆಗೆ ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "KLE KVK Mattikoppa & ICAR-CRIDA Belagavi Contingency Plan",
    },
    {
        "crop_id": "sugarcane",
        "crop_name_en": "Sugarcane",
        "crop_name_kn": "ಕಬ್ಬು",
        "zones": ["northern_transitional", "northern_dry"],
        "primary_zones": [],
        "seasons": ["kharif", "rabi", "summer"],
        "suitable_soils": ["black", "red_loam"],
        "conditional_soils": [],
        "irrigation_mode": "irrigation_required",
        "water_demand_level": "high",
        "water_demand_en": "High year-round water demand; requires assured canal command or reliable drip irrigation across 12 months (KLE KVK / KVK Tukkanatti).",
        "water_demand_kn": "ವರ್ಷಪೂರ್ತಿ ಹೆಚ್ಚಿನ ನೀರಿನ ಬೇಡಿಕೆ; 12 ತಿಂಗಳ ಖಚಿತ ಕಾಲುವೆ ನೀರಾವರಿ ಅಥವಾ ಹನಿ ನೀರಾವರಿ ಸೌಲಭ್ಯ ಕಡ್ಡಾಯ.",
        "unsuitable_conditions_en": "Strictly unsuitable for rainfed farms and high-risk on borewell-only farms in groundwater-stressed taluks without drip irrigation.",
        "unsuitable_conditions_kn": "ಮಳೆಯಾಶ್ರಿತ ಜಮೀನುಗಳಿಗೆ ಮತ್ತು ಅಂತರ್ಜಲ ಒತ್ತಡವಿರುವ ತಾಲ್ಲೂಕುಗಳಲ್ಲಿ ಕೊಳವೆಬಾವಿ ಮಾತ್ರ ಅವಲಂಬಿಸಿದ ಜಮೀನುಗಳಿಗೆ ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "KLE KVK Mattikoppa & ICAR-BIRDS KVK Tukkanatti",
    },
    {
        "crop_id": "summer_vegetables",
        "crop_name_en": "Summer Vegetables (Tomato / Chilli / Onion / Brinjal)",
        "crop_name_kn": "ಬೇಸಿಗೆ ತರಕಾರಿ (ಟೊಮೆಟೊ / ಮೆಣಸಿನಕಾಯಿ / ಈರುಳ್ಳಿ)",
        "zones": ["northern_transitional", "northern_dry", "hilly"],
        "primary_zones": [],
        "seasons": ["summer"],
        "suitable_soils": ["red_loam", "black"],
        "conditional_soils": ["lateritic"],
        "irrigation_mode": "irrigation_required",
        "water_demand_level": "moderate",
        "water_demand_en": "Moderate to high water demand in Summer; KVK recommends drip/sprinkler micro-irrigation and mulching to manage heat stress.",
        "water_demand_kn": "ಬೇಸಿಗೆಯಲ್ಲಿ ಮಧ್ಯಮ-ಹೆಚ್ಚು ನೀರಿನ ಬೇಡಿಕೆ; ಹನಿ ನೀರಾವರಿ ಮತ್ತು ಮಲ್ಚಿಂಗ್ ಪದ್ಧತಿ ಬಳಸಲು KVK ಸಲಹೆ ನೀಡುತ್ತದೆ.",
        "unsuitable_conditions_en": "Strictly unsuitable without reliable irrigation in Summer or during severe local well depletion.",
        "unsuitable_conditions_kn": "ನೀರಾವರಿ ಸೌಲಭ್ಯವಿಲ್ಲದೆ ಅಥವಾ ಬಾವಿ ನೀರು ಬತ್ತುವ ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ ಬೇಸಿಗೆಯಲ್ಲಿ ಬೆಳೆಯಲು ಸೂಕ್ತವಲ್ಲ.",
        "source_reference": "KLE KVK Mattikoppa & ICAR-BIRDS KVK Tukkanatti",
    },
]


def _compute_simple_mann_kendall_direction(years: list[int], depths: list[float]) -> str:
    """
    Deterministic trend direction from pre-monsoon annual depths (higher m bgl = deeper).
    Requires >= 5 distinct years.
    """
    n = len(years)
    if n < 5:
        return "insufficient_data"
    s = 0
    for i in range(n - 1):
        for j in range(i + 1, n):
            diff = depths[j] - depths[i]
            if diff > 0.01:
                s += 1
            elif diff < -0.01:
                s -= 1
    var_s = (n * (n - 1) * (2 * n + 5)) / 18.0
    if var_s <= 0:
        return "no_clear_trend"
    z = (s - 1) / np.sqrt(var_s) if s > 0 else ((s + 1) / np.sqrt(var_s) if s < 0 else 0.0)
    if z >= 1.645:
        return "deepening"
    if z <= -1.645:
        return "recovering"
    return "no_clear_trend"


def get_taluk_groundwater_context(taluk_name: str, db: Session) -> dict:
    """
    Retrieve monitoring-station depth context and official GEC-2015 status for a Belagavi taluk.
    Never infers farm borewell availability or borrows stations from other taluks.
    """
    taluk_meta = resolve_belagavi_taluk(taluk_name)
    if not taluk_meta:
        return {
            "available": False,
            "taluk": taluk_name,
            "station_count": 0,
            "official_gec_status": "Unassessed",
            "reason": f"'{taluk_name}' is not a validated Belagavi taluk.",
        }

    block_aliases = [b.lower() for b in taluk_meta["station_blocks"]]
    stations = (
        db.query(Station)
        .filter(or_(Station.district.ilike("%belagavi%"), Station.district.ilike("%belgaum%")))
        .all()
    )
    taluk_stations = [
        s for s in stations if s.block and s.block.strip().lower() in block_aliases
    ]

    station_count = len(taluk_stations)
    latest_depths = []
    latest_years = []
    yearly_pre_depths: dict[int, list[float]] = {}

    if taluk_stations:
        st_ids = [s.station_id for s in taluk_stations]
        readings = (
            db.query(DWLRReading)
            .filter(
                DWLRReading.station_id.in_(st_ids),
                DWLRReading.water_level_m.isnot(None),
                ~DWLRReading.data_quality_flag.in_(["E", "M", "S", "X"]),
            )
            .order_by(DWLRReading.timestamp)
            .all()
        )
        by_station: dict[str, list] = {}
        for r in readings:
            by_station.setdefault(r.station_id, []).append(r)
            if r.timestamp:
                yr = r.timestamp.year
                mo = r.timestamp.month
                if mo in (3, 4, 5, 6):
                    yearly_pre_depths.setdefault(yr, []).append(float(r.water_level_m))

        for st_id, rows in by_station.items():
            last_r = rows[-1]
            latest_depths.append(round(float(last_r.water_level_m), 2))
            if last_r.timestamp:
                latest_years.append(last_r.timestamp.year)

    sorted_yrs = sorted(yearly_pre_depths.keys())
    recent_yrs = sorted_yrs[-10:]
    yr_means = [float(np.mean(yearly_pre_depths[y])) for y in recent_yrs]
    trend_dir = _compute_simple_mann_kendall_direction(recent_yrs, yr_means)

    # Official CGWB GEC-2015 status for this taluk (NEVER guess for unassessed taluks)
    gec_block = taluk_meta.get("gec_block_name")
    official_status = "Unassessed"
    official_soe_pct = None
    official_year = None
    official_source = None
    official_note_en = "No separate official CGWB GEC-2015 record is verified in the platform registry for this taluk."
    official_note_kn = "ಈ ತಾಲ್ಲೂಕಿಗೆ ಪ್ರತ್ಯೇಕ ಅಧಿಕೃತ CGWB ಜಿ.ಇ.ಸಿ-2015 ಅಂತರ್ಜಲ ಮೌಲ್ಯಮಾಪನ ದಾಖಲೆ ಲಭ್ಯವಿಲ್ಲ."

    if gec_block:
        try:
            cid = build_canonical_id("Karnataka", "Belagavi", gec_block)
            gec_res = evaluate_block_administrative_unit(
                block_name=gec_block,
                district="Belagavi",
                state="Karnataka",
                canonical_id=cid,
                db=db,
            )
            raw_cat = (gec_res.get("official_category") or gec_res.get("category") or "unassessed").strip().lower().replace("_", "-")
            cat_display_map = {
                "safe": "Safe",
                "semi-critical": "Semi-Critical",
                "critical": "Critical",
                "over-exploited": "Over-Exploited",
                "unassessed": "Unassessed",
            }
            official_status = cat_display_map.get(raw_cat, "Unassessed")
            official_soe_pct = gec_res.get("stage_of_extraction_pct")
            official_year = gec_res.get("assessment_year")
            official_source = gec_res.get("soe_source")
            if official_status and official_status.lower() != "unassessed":
                official_note_en = (
                    f"Official CGWB GEC-2015 taluk classification: {official_status}"
                    + (f" (Stage of Extraction: {official_soe_pct}%)" if official_soe_pct is not None else "")
                    + ". Applies to the administrative taluk as a whole."
                )
                status_kn_map = {
                    "safe": "ಸುರಕ್ಷಿತ",
                    "semi-critical": "ಅರೆ-ನಿರ್ಣಾಯಕ",
                    "critical": "ನಿರ್ಣಾಯಕ",
                    "over-exploited": "ಅತಿಯಾಗಿ ಬಳಸಲ್ಪಟ್ಟ",
                }
                skn = status_kn_map.get(official_status.lower(), official_status)
                official_note_kn = (
                    f"ಅಧಿಕೃತ CGWB ಜಿ.ಇ.ಸಿ-2015 ತಾಲ್ಲೂಕು ವರ್ಗೀಕರಣ: {skn}"
                    + (f" (ಬಳಕೆಯ ಪ್ರಮಾಣ: {official_soe_pct}%)" if official_soe_pct is not None else "")
                    + ". ಇದು ಸಂಪೂರ್ಣ ತಾಲ್ಲೂಕಿಗೆ ಅನ್ವಯಿಸುತ್ತದೆ."
                )
        except Exception as e:
            log.warning(f"Could not evaluate GEC-2015 status for {taluk_meta['taluk']}: {e}")

    has_station_obs = len(latest_depths) > 0
    return {
        "available": has_station_obs or (official_status.lower() != "unassessed"),
        "taluk": taluk_meta["taluk"],
        "station_count": station_count,
        "stations_with_readings": len(latest_depths),
        "station_names": [s.station_name or s.station_id for s in taluk_stations[:8]],
        "latest_observation_year": max(latest_years) if latest_years else None,
        "latest_depth_mean_mbgl": round(float(np.mean(latest_depths)), 2) if latest_depths else None,
        "latest_depth_min_mbgl": round(float(min(latest_depths)), 2) if latest_depths else None,
        "latest_depth_max_mbgl": round(float(max(latest_depths)), 2) if latest_depths else None,
        "premonsoon_trend_direction": trend_dir,
        "trend_years_count": len(recent_yrs),
        "official_gec_status": official_status,
        "official_soe_pct": official_soe_pct,
        "official_assessment_year": official_year,
        "official_source": official_source,
        "official_note_en": official_note_en,
        "official_note_kn": official_note_kn,
        "safety_note_en": (
            "Important: CGWB observation station depth is a regional reference and does NOT measure your "
            "individual farm borewell water level or guaranteed pumping volume."
        ),
        "safety_note_kn": (
            "ಪ್ರಮುಖ ಸೂಚನೆ: CGWB ವೀಕ್ಷಣಾ ಕೇಂದ್ರದ ಆಳವು ಪ್ರಾದೇಶಿಕ ಸೂಚಕವಾಗಿದ್ದು, ನಿಮ್ಮ ಜಮೀನಿನ ವೈಯಕ್ತಿಕ ಕೊಳವೆಬಾವಿಯ "
            "ನೀರಿನ ಮಟ್ಟ ಅಥವಾ ಲಭ್ಯವಿರುವ ನೀರಿನ ಪ್ರಮಾಣವನ್ನು ಖಾತರಿಪಡಿಸುವುದಿಲ್ಲ."
        ),
    }


def _effective_irrigation_mode(crop: dict, zone_id: str, season: str) -> str:
    mode = crop["irrigation_mode"]
    if mode == "zone_dependent":
        if crop["crop_id"] == "paddy":
            if season == "kharif" and zone_id == "hilly":
                return "rainfed_viable"
            if season == "kharif" and zone_id == "northern_transitional":
                return "protective_recommended"
            return "irrigation_required"
    if mode == "season_dependent":
        if crop["crop_id"] == "groundnut":
            return "rainfed_viable" if season == "kharif" else "irrigation_required"
    if crop["crop_id"] == "maize":
        if season == "kharif" and zone_id == "northern_transitional":
            return "rainfed_viable"
        if season == "kharif" and zone_id == "northern_dry":
            return "protective_recommended"
        return "irrigation_required"
    return mode


def evaluate_belagavi_crop_advisory(
    taluk_name: str,
    season: str,
    soil_type: str,
    irrigation: str,
    db: Optional[Session] = None,
    target_year: Optional[int] = None,
    rainfall_summary_override: Optional[dict] = None,
    groundwater_context_override: Optional[dict] = None,
) -> dict:
    """
    Transparent rule-based Belagavi Crop & Water Suitability Engine.
    Supports deterministic overrides for clean, isolated unit testing without fake DB claims.
    """
    season_key = str(season or "").strip().lower()
    soil_key = str(soil_type or "unknown").strip().lower()
    irr_key = str(irrigation or "other_unknown").strip().lower()

    if season_key not in VALID_SEASONS:
        season_key = "kharif"
    if soil_key not in VALID_SOILS:
        soil_key = "unknown"
    if irr_key not in VALID_IRRIGATION:
        irr_key = "other_unknown"

    kvk_disclaimer_en = (
        "Advisory Notice: This crop suitability summary is decision support based on regional rainfall, "
        "agro-climatic zone, and monitoring-well context. Always verify seed variety, sowing window, and local "
        "water availability with KLE KVK (Mattikoppa), ICAR-BIRDS KVK (Tukkanatti), or your nearest Raita Samparka Kendra before planting."
    )
    kvk_disclaimer_kn = (
        "ಸಲಹಾ ಸೂಚನೆ: ಈ ಬೆಳೆ ಸೂಕ್ತತಾ ಸಾರಾಂಶವು ಪ್ರಾದೇಶಿಕ ಮಳೆ, ಕೃಷಿ-ಹವಾಮಾನ ವಲಯ ಮತ್ತು ವೀಕ್ಷಣಾ ಬಾವಿ ಮಾಹಿತಿಯನ್ನು ಆಧರಿಸಿದ "
        "ನಿರ್ಧಾರ ಸಹಾಯಕ ಮಾತ್ರ. ಬಿತ್ತನೆಗೂ ಮುನ್ನ ತಳಿ, ಬಿತ್ತನೆ ಸಮಯ ಮತ್ತು ಸ್ಥಳೀಯ ನೀರಿನ ಲಭ್ಯತೆಯನ್ನು ಸ್ಥಳೀಯ ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರ "
        "(KLE KVK ಮತ್ತಿಕೊಪ್ಪ / ICAR KVK ತುಕ್ಕಾನಟ್ಟಿ) ಅಥವಾ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರದಲ್ಲಿ ದೃಢೀಕರಿಸಿ."
    )

    # ── Guard 1: Strict Belagavi Taluk Validation (never guess unmapped taluks) ──
    taluk_meta = resolve_belagavi_taluk(taluk_name)
    if not taluk_meta:
        return {
            "supported": False,
            "district": "Belagavi",
            "taluk_input": taluk_name,
            "advisory_status": "Insufficient Data",
            "advisory_status_kn": "ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ",
            "reason_en": f"'{taluk_name}' is outside Belagavi district or not in the validated 15-taluk Belagavi registry. Agro-climatic zone cannot be guessed.",
            "reason_kn": f"'{taluk_name}' ಬೆಳಗಾವಿ ಜಿಲ್ಲೆಯ ದೃಢೀಕೃತ 15 ತಾಲ್ಲೂಕುಗಳ ಪಟ್ಟಿಯಲ್ಲಿ ಇಲ್ಲ. ಕೃಷಿ-ಹವಾಮಾನ ವಲಯವನ್ನು ಊಹಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.",
            "candidates": [],
            "rainfall_summary": None,
            "groundwater_context": None,
            "kvk_disclaimer_en": kvk_disclaimer_en,
            "kvk_disclaimer_kn": kvk_disclaimer_kn,
            "inputs": {"taluk": taluk_name, "season": season_key, "soil_type": soil_key, "irrigation": irr_key},
        }

    # Fetch rainfall & groundwater context (or use test fixture overrides)
    if rainfall_summary_override is not None:
        rainfall = rainfall_summary_override
    elif db is not None:
        rainfall = get_belagavi_taluk_rainfall(taluk_meta["taluk"], db, season=season_key, target_year=target_year)
    else:
        rainfall = {"available": False, "reason": "No database session provided."}

    if groundwater_context_override is not None:
        gw_ctx = groundwater_context_override
    elif db is not None:
        gw_ctx = get_taluk_groundwater_context(taluk_meta["taluk"], db)
    else:
        gw_ctx = {
            "available": False,
            "taluk": taluk_meta["taluk"],
            "station_count": 0,
            "official_gec_status": "Unassessed",
            "safety_note_en": "CGWB monitoring station depth is not a farm borewell supply guarantee.",
            "safety_note_kn": "CGWB ವೀಕ್ಷಣಾ ಕೇಂದ್ರದ ಆಳವು ವೈಯಕ್ತಿಕ ಕೊಳವೆಬಾವಿ ನೀರಿನ ಖಾತರಿ ಅಲ್ಲ.",
        }

    zone = taluk_meta["zone"]
    zone_id = taluk_meta["zone_id"]

    # ── Guard 2: Missing Rainfall Data -> Insufficient Data ───────────────────
    seasonal_rf = (rainfall or {}).get("seasonal_summary") or {}
    if not rainfall or not rainfall.get("available") or seasonal_rf.get("total_mm") is None:
        return {
            "supported": True,
            "district": "Belagavi",
            "taluk": taluk_meta["taluk"],
            "taluk_kn": taluk_meta["taluk_kn"],
            "agro_climatic_zone": zone,
            "taluk_classification_basis": taluk_meta["classification_basis"],
            "advisory_status": "Insufficient Data",
            "advisory_status_kn": "ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ",
            "reason_en": (
                f"Verified seasonal rainfall observations are unavailable for {taluk_meta['taluk']} ({season_key.title()}). "
                "A reliable crop suitability recommendation cannot be issued without observed rainfall records."
            ),
            "reason_kn": (
                f"{taluk_meta['taluk']} ತಾಲ್ಲೂಕಿನ {season_key.title()} ಹಂಗಾಮಿನ ದೃಢೀಕೃತ ಮಳೆ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ. "
                "ದೃಢೀಕೃತ ಮಳೆ ಮಾಹಿತಿ ಇಲ್ಲದೆ ಬೆಳೆ ಸಲಹೆ ನೀಡಲು ಸಾಧ್ಯವಿಲ್ಲ."
            ),
            "candidates": [],
            "rainfall_summary": rainfall,
            "groundwater_context": gw_ctx,
            "kvk_disclaimer_en": kvk_disclaimer_en,
            "kvk_disclaimer_kn": kvk_disclaimer_kn,
            "inputs": {"taluk": taluk_meta["taluk"], "season": season_key, "soil_type": soil_key, "irrigation": irr_key},
        }

    # ── Guard 3: Missing Both Soil AND Irrigation, or Unknown Irrigation in Dry Season ──
    if soil_key == "unknown" and irr_key == "other_unknown":
        return {
            "supported": True,
            "district": "Belagavi",
            "taluk": taluk_meta["taluk"],
            "taluk_kn": taluk_meta["taluk_kn"],
            "agro_climatic_zone": zone,
            "taluk_classification_basis": taluk_meta["classification_basis"],
            "advisory_status": "Insufficient Data",
            "advisory_status_kn": "ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ",
            "reason_en": (
                "Both soil type and irrigation availability are Unknown. Please select your field's soil group "
                "and irrigation source (or confirm with your Raita Samparka Kendra) before choosing crops."
            ),
            "reason_kn": (
                "ಮಣ್ಣಿನ ವಿಧ ಮತ್ತು ನೀರಾವರಿ ಸೌಲಭ್ಯ ಎರಡೂ ತಿಳಿದಿಲ್ಲ. ಬೆಳೆ ಆಯ್ಕೆಗೂ ಮುನ್ನ ದಯವಿಟ್ಟು ಮಣ್ಣು ಮತ್ತು ನೀರಾವರಿ "
                "ಮಾಹಿತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರವನ್ನು ಸಂಪರ್ಕಿಸಿ."
            ),
            "candidates": [],
            "rainfall_summary": rainfall,
            "groundwater_context": gw_ctx,
            "kvk_disclaimer_en": kvk_disclaimer_en,
            "kvk_disclaimer_kn": kvk_disclaimer_kn,
            "inputs": {"taluk": taluk_meta["taluk"], "season": season_key, "soil_type": soil_key, "irrigation": irr_key},
        }

    if irr_key == "other_unknown" and season_key in ("summer", "rabi"):
        return {
            "supported": True,
            "district": "Belagavi",
            "taluk": taluk_meta["taluk"],
            "taluk_kn": taluk_meta["taluk_kn"],
            "agro_climatic_zone": zone,
            "taluk_classification_basis": taluk_meta["classification_basis"],
            "advisory_status": "Insufficient Data",
            "advisory_status_kn": "ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ",
            "reason_en": (
                f"{season_key.title()} cropping in {taluk_meta['taluk']} depends critically on whether irrigation or conserved "
                "black-soil moisture is available. Confirm your irrigation status before selecting crops."
            ),
            "reason_kn": (
                f"{taluk_meta['taluk']} ತಾಲ್ಲೂಕಿನಲ್ಲಿ {season_key.title()} ಬೆಳೆಗಳಿಗೆ ನೀರಾವರಿ ಅಥವಾ ಮಣ್ಣಿನ ತೇವಾಂಶ ಲಭ್ಯತೆ "
                "ನಿರ್ಣಾಯಕವಾಗಿದೆ. ಬೆಳೆ ಆಯ್ಕೆಗೂ ಮುನ್ನ ನೀರಾವರಿ ಸ್ಥಿತಿಯನ್ನು ದೃಢೀಕರಿಸಿ."
            ),
            "candidates": [],
            "rainfall_summary": rainfall,
            "groundwater_context": gw_ctx,
            "kvk_disclaimer_en": kvk_disclaimer_en,
            "kvk_disclaimer_kn": kvk_disclaimer_kn,
            "inputs": {"taluk": taluk_meta["taluk"], "season": season_key, "soil_type": soil_key, "irrigation": irr_key},
        }

    # Rainfed Summer guard across Belagavi
    if season_key == "summer" and irr_key == "rainfed":
        return {
            "supported": True,
            "district": "Belagavi",
            "taluk": taluk_meta["taluk"],
            "taluk_kn": taluk_meta["taluk_kn"],
            "agro_climatic_zone": zone,
            "taluk_classification_basis": taluk_meta["classification_basis"],
            "advisory_status": "Insufficient Data",
            "advisory_status_kn": "ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ",
            "reason_en": (
                f"Rainfed Summer field cropping is generally unsuitable across {taluk_meta['taluk']} ({zone['name_en']}) "
                f"due to low Summer rainfall ({seasonal_rf.get('total_mm')} mm recorded in {rainfall.get('target_year')}) and high evaporative demand. "
                "Summer cultivation requires assured canal or reliable borewell irrigation."
            ),
            "reason_kn": (
                f"ಬೇಸಿಗೆಯಲ್ಲಿ ಕಡಿಮೆ ಮಳೆ ({rainfall.get('target_year')} ರಲ್ಲಿ {seasonal_rf.get('total_mm')} ಮಿ.ಮೀ) ಮತ್ತು ಹೆಚ್ಚಿನ "
                f"ತಾಪಮಾನದ ಕಾರಣ {taluk_meta['taluk']} ತಾಲ್ಲೂಕಿನಲ್ಲಿ ಮಳೆಯಾಶ್ರಿತ ಬೇಸಿಗೆ ಬೆಳೆಗಳು ಸೂಕ್ತವಲ್ಲ. "
                "ಬೇಸಿಗೆ ಬೇಸಾಯಕ್ಕೆ ಖಚಿತ ಕಾಲುವೆ ಅಥವಾ ಕೊಳವೆಬಾವಿ ನೀರಾವರಿ ಅಗತ್ಯ."
            ),
            "candidates": [],
            "rainfall_summary": rainfall,
            "groundwater_context": gw_ctx,
            "kvk_disclaimer_en": kvk_disclaimer_en,
            "kvk_disclaimer_kn": kvk_disclaimer_kn,
            "inputs": {"taluk": taluk_meta["taluk"], "season": season_key, "soil_type": soil_key, "irrigation": irr_key},
        }

    # Evaluate rainfall stress & groundwater stress indicators
    season_rf_mm = seasonal_rf.get("total_mm")
    dev_pct = seasonal_rf.get("deviation_vs_observed_baseline_pct")
    max_dry_spell = seasonal_rf.get("max_consecutive_dry_spell_days")
    is_rainfall_deficit = dev_pct is not None and dev_pct <= -25.0
    has_long_dry_spell = max_dry_spell is not None and max_dry_spell >= 21 and season_key == "kharif"

    gec_status = (gw_ctx.get("official_gec_status") or "Unassessed").strip().lower().replace("_", "-")
    gw_trend = gw_ctx.get("premonsoon_trend_direction") or "insufficient_data"
    gw_obs_missing = (gw_ctx.get("stations_with_readings", 0) == 0) and (gec_status == "unassessed")
    gw_stressed = gec_status in ("semi-critical", "critical", "over-exploited") or gw_trend == "deepening"
    gw_severe = gec_status in ("critical", "over-exploited")

    evaluated = []
    for crop in CROP_CATALOGUE:
        if zone_id not in crop["zones"] or season_key not in crop["seasons"]:
            continue

        eff_irr_mode = _effective_irrigation_mode(crop, zone_id, season_key)

        # Irrigation filter
        if irr_key == "rainfed" and eff_irr_mode == "irrigation_required":
            continue

        # Soil compatibility check
        soil_match = "exact"
        if soil_key == "unknown":
            soil_match = "unknown"
        elif soil_key in crop["suitable_soils"]:
            soil_match = "exact"
        elif soil_key in crop.get("conditional_soils", []):
            soil_match = "conditional"
        else:
            # Incompatible soil type
            continue

        # Borewell + Severe Groundwater Stress exclusion for High Water crops
        if irr_key == "borewell" and crop["water_demand_level"] == "high" and gw_severe:
            continue

        # Determine Label ('Suitable Candidate' or 'Conditional') and transparent reasons
        label = "Suitable Candidate"
        label_kn = "ಸೂಕ್ತ ಬೆಳೆ ಆಯ್ಕೆ"
        limitations_en = []
        limitations_kn = []
        supporting_en = [
            f"Recommended for {zone['name_en']} ({taluk_meta['taluk']} taluk) in {SEASON_OPTIONS[[s['id'] for s in SEASON_OPTIONS].index(season_key)]['label_en']}.",
            f"Observed {season_key.title()} rainfall ({rainfall.get('target_year')}): {season_rf_mm} mm across {seasonal_rf.get('rainy_days')} rainy days.",
        ]
        supporting_kn = [
            f"{zone['name_kn']} ({taluk_meta['taluk']} ತಾಲ್ಲೂಕು) ಹಂಗಾಮಿಗೆ KVK/UAS ಮಾರ್ಗಸೂಚಿ ಪ್ರಕಾರ ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ.",
            f"{rainfall.get('target_year')} ರ {season_key.title()} ಅವಧಿಯಲ್ಲಿ {season_rf_mm} ಮಿ.ಮೀ ಮಳೆ ({seasonal_rf.get('rainy_days')} ಮಳೆ ದಿನಗಳು) ದಾಖಲಾಗಿದೆ.",
        ]

        # Rule A: Unknown Soil caps suitability at Conditional
        if soil_match == "unknown":
            label = "Conditional"
            limitations_en.append("Field soil type is marked Unknown; verify local soil texture/drainage before sowing.")
            limitations_kn.append("ಮಣ್ಣಿನ ವಿಧ 'ತಿಳಿದಿಲ್ಲ' ಎಂದು ಆಯ್ಕೆಯಾಗಿದೆ; ಬಿತ್ತನೆಗೂ ಮುನ್ನ ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ/ಗುಣಮಟ್ಟ ದೃಢೀಕರಿಸಿ.")
        elif soil_match == "conditional":
            label = "Conditional"
            soil_lbl_en = next((s["label_en"] for s in SOIL_OPTIONS if s["id"] == soil_key), soil_key)
            soil_lbl_kn = next((s["label_kn"] for s in SOIL_OPTIONS if s["id"] == soil_key), soil_key)
            limitations_en.append(f"Secondary suitability on {soil_lbl_en}; requires good drainage or moisture conservation.")
            limitations_kn.append(f"{soil_lbl_kn} ಮಣ್ಣಿನಲ್ಲಿ ಮಧ್ಯಮ ಸೂಕ್ತತೆ; ಉತ್ತಮ ಬಸಿದುಹೋಗುವಿಕೆ ಅಥವಾ ತೇವಾಂಶ ಸಂರಕ್ಷಣೆ ಅಗತ್ಯ.")
        else:
            soil_lbl_en = next((s["label_en"] for s in SOIL_OPTIONS if s["id"] == soil_key), soil_key)
            soil_lbl_kn = next((s["label_kn"] for s in SOIL_OPTIONS if s["id"] == soil_key), soil_key)
            supporting_en.append(f"Soil match: {soil_lbl_en}.")
            supporting_kn.append(f"ಮಣ್ಣಿನ ಹೊಂದಾಣಿಕೆ: {soil_lbl_kn}.")

        # Rule B: Unknown irrigation in Kharif caps at Conditional
        if irr_key == "other_unknown":
            label = "Conditional"
            limitations_en.append("Irrigation source is Unknown; suitability depends on timely seasonal rainfall or confirmed farm water source.")
            limitations_kn.append("ನೀರಾವರಿ ಮೂಲ ತಿಳಿದಿಲ್ಲ; ಬೆಳೆಯ ಯಶಸ್ಸು ಸಮಯೋಚಿತ ಮಳೆ ಅಥವಾ ಜಮೀನಿನ ನೀರಿನ ಲಭ್ಯತೆಯನ್ನು ಅವಲಂಬಿಸಿದೆ.")

        # Rule C: Rainfed + protective irrigation recommended
        if irr_key == "rainfed" and eff_irr_mode == "protective_recommended":
            label = "Conditional"
            limitations_en.append("Protective supplemental irrigation is recommended during dry spells or critical growth stages.")
            limitations_kn.append("ಮಳೆ ಬಿಡುವಿನ ಸಮಯದಲ್ಲಿ ಅಥವಾ ಬೆಳೆಯ ಪ್ರಮುಖ ಹಂತಗಳಲ್ಲಿ ರಕ್ಷಣಾತ್ಮಕ ನೀರಾವರಿ ಅಗತ್ಯವಾಗಬಹುದು.")

        # Rule D: Rainfall deficit / long dry spell handling
        is_severe_deficit = dev_pct is not None and dev_pct <= -45.0
        if (is_rainfall_deficit or has_long_dry_spell) and irr_key in ("rainfed", "other_unknown"):
            if crop["water_demand_level"] in ("moderate", "high") or is_severe_deficit:
                label = "Conditional"
            if is_rainfall_deficit:
                limitations_en.append(f"Observed seasonal rainfall is {abs(dev_pct)}% below this taluk's 2021–2025 gauge average.")
                limitations_kn.append(f"ಈ ಹಂಗಾಮಿನ ಮಳೆ ಕಳೆದ 5 ವರ್ಷಗಳ ಸರಾಸರಿಗಿಂತ ಶೇ. {abs(dev_pct)} ರಷ್ಟು ಕಡಿಮೆಯಿದೆ.")
            if has_long_dry_spell:
                limitations_en.append(f"Observed dry spell reached {max_dry_spell} consecutive days (<2.5 mm/day); moisture conservation is essential.")
                limitations_kn.append(f"ಸತತ {max_dry_spell} ದಿನಗಳ ಒಣ ಹವೆ ದಾಖಲಾಗಿದೆ; ಮಣ್ಣಿನ ತೇವಾಂಶ ಸಂರಕ್ಷಣೆ ಅತ್ಯಗತ್ಯ.")

        # Rule E: Borewell groundwater rules
        if irr_key == "borewell":
            if gw_stressed and crop["water_demand_level"] in ("high", "moderate"):
                label = "Conditional"
                limitations_en.append(
                    f"Groundwater caution: {gw_ctx.get('official_note_en')} Verify individual borewell yield and prefer drip/sprinkler irrigation."
                )
                limitations_kn.append(
                    f"ಅಂತರ್ಜಲ ಎಚ್ಚರಿಕೆ: {gw_ctx.get('official_note_kn')} ನಿಮ್ಮ ಕೊಳವೆಬಾವಿಯ ನೀರಿನ ಸಾಮರ್ಥ್ಯ ಪರಿಶೀಲಿಸಿ ಹನಿ/ತುಂತುರು ನೀರಾವರಿ ಬಳಸಿ."
                )
            elif gw_obs_missing and crop["water_demand_level"] in ("high", "moderate"):
                label = "Conditional"
                limitations_en.append(
                    f"No CGWB monitoring-station groundwater series is recorded in {taluk_meta['taluk']}; confirm local borewell water availability before planting."
                )
                limitations_kn.append(
                    f"{taluk_meta['taluk']} ತಾಲ್ಲೂಕಿನಲ್ಲಿ CGWB ಅಂತರ್ಜಲ ವೀಕ್ಷಣಾ ಕೇಂದ್ರದ ದಾಖಲೆ ಲಭ್ಯವಿಲ್ಲ; ಬಿತ್ತನೆಗೂ ಮುನ್ನ ಸ್ಥಳೀಯ ಬಾವಿ ನೀರು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ."
                )

        # Rule F: Canal irrigation explicit note for high-demand crops
        if irr_key == "canal":
            supporting_en.append("Canal/surface irrigation availability supports scheduled irrigation stages.")
            supporting_kn.append("ಕಾಲುವೆ/ಮೇಲ್ಮೈ ನೀರಾವರಿ ಲಭ್ಯತೆಯು ನಿಗದಿತ ಹಂತಗಳಲ್ಲಿ ನೀರು ಒದಗಿಸಲು ನೆರವಾಗುತ್ತದೆ.")

        if label == "Conditional":
            label_kn = "ಷರತ್ತುಬದ್ಧ ಸೂಕ್ತತೆ"

        # Irrigation requirement summary
        if eff_irr_mode == "rainfed_viable":
            irr_req_en = "Rainfed viable under normal seasonal rainfall; life-saving irrigation beneficial during prolonged dry spells."
            irr_req_kn = "ಸಾಮಾನ್ಯ ಮುಂಗಾರು/ತೇವಾಂಶದಲ್ಲಿ ಮಳೆಯಾಶ್ರಿತವಾಗಿ ಬೆಳೆಯಬಹುದು; ದೀರ್ಘ ಒಣ ಹವೆಯಲ್ಲಿ ರಕ್ಷಣಾತ್ಮಕ ನೀರು ಉಪಯುಕ್ತ."
        elif eff_irr_mode == "protective_recommended":
            irr_req_en = "Protective/supplemental irrigation recommended at critical stages or in dry tracts."
            irr_req_kn = "ಬೆಳೆಯ ನಿರ್ಣಾಯಕ ಹಂತಗಳಲ್ಲಿ ಅಥವಾ ಒಣ ಪ್ರದೇಶದಲ್ಲಿ ರಕ್ಷಣಾತ್ಮಕ ನೀರಾವರಿ ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ."
        else:
            irr_req_en = "Assured irrigation required (canal or reliable drip/borewell supply)."
            irr_req_kn = "ಖಚಿತ ನೀರಾವರಿ ಸೌಲಭ್ಯ (ಕಾಲುವೆ ಅಥವಾ ವಿಶ್ವಾಸಾರ್ಹ ಹನಿ/ಕೊಳವೆಬಾವಿ ನೀರಾವರಿ) ಅಗತ್ಯ."

        why_en = (
            f"{crop['crop_name_en']} aligns with {zone['name_en']} practices for the {season_key.title()} season "
            f"based on {crop['source_reference']}. {crop['water_demand_en']}"
        )
        why_kn = (
            f"{crop['crop_name_kn']} ಬೆಳೆಯು {zone['name_kn']} ಹಂಗಾಮಿನ ಕೃಷಿ ಪದ್ಧತಿಗೆ ಹೊಂದಿಕೊಳ್ಳುತ್ತದೆ. "
            f"{crop['water_demand_kn']}"
        )

        # Deterministic ranking tuple (no percentage score emitted)
        zone_prio = crop.get("zone_priority", {}).get(zone_id, 3)
        rank_key = (
            0 if label == "Suitable Candidate" else 1,
            zone_prio,
            0 if zone_id in crop.get("primary_zones", []) else 1,
            {"low": 0, "moderate": 1, "high": 2}.get(crop["water_demand_level"], 1),
            crop["crop_name_en"],
        )

        evaluated.append((
            rank_key,
            {
                "crop_id": crop["crop_id"],
                "crop_name_en": crop["crop_name_en"],
                "crop_name_kn": crop["crop_name_kn"],
                "label": label,
                "label_kn": label_kn,
                "water_demand_level": crop["water_demand_level"],
                "why_suitable_en": why_en,
                "why_suitable_kn": why_kn,
                "supporting_conditions_en": supporting_en,
                "supporting_conditions_kn": supporting_kn,
                "irrigation_requirement_en": irr_req_en,
                "irrigation_requirement_kn": irr_req_kn,
                "limitations_en": limitations_en if limitations_en else ["Monitor local rainfall distribution and soil moisture regularly."],
                "limitations_kn": limitations_kn if limitations_kn else ["ಸ್ಥಳೀಯ ಮಳೆ ಹಂಚಿಕೆ ಮತ್ತು ಮಣ್ಣಿನ ತೇವಾಂಶವನ್ನು ನಿಯಮಿತವಾಗಿ ಗಮನಿಸಿ."],
                "unsuitable_conditions_en": crop["unsuitable_conditions_en"],
                "unsuitable_conditions_kn": crop["unsuitable_conditions_kn"],
                "source_reference": crop["source_reference"],
            },
        ))

    evaluated.sort(key=lambda x: x[0])
    shortlist = [item for _, item in evaluated[:3]]

    if not shortlist:
        return {
            "supported": True,
            "district": "Belagavi",
            "taluk": taluk_meta["taluk"],
            "taluk_kn": taluk_meta["taluk_kn"],
            "agro_climatic_zone": zone,
            "taluk_classification_basis": taluk_meta["classification_basis"],
            "advisory_status": "Insufficient Data",
            "advisory_status_kn": "ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ",
            "reason_en": (
                f"No authoritative crop candidate satisfies all soil, irrigation, and groundwater-safety rules for "
                f"{taluk_meta['taluk']} in {season_key.title()} with the selected constraints."
            ),
            "reason_kn": (
                f"ಆಯ್ಕೆ ಮಾಡಿದ ಮಣ್ಣು, ನೀರಾವರಿ ಮತ್ತು ಅಂತರ್ಜಲ ಸುರಕ್ಷತಾ ನಿಯಮಗಳ ಅಡಿಯಲ್ಲಿ {taluk_meta['taluk']} ತಾಲ್ಲೂಕಿನ "
                f"{season_key.title()} ಹಂಗಾಮಿಗೆ ಸೂಕ್ತ ಬೆಳೆ ಆಯ್ಕೆ ಕಂಡುಬಂದಿಲ್ಲ."
            ),
            "candidates": [],
            "rainfall_summary": rainfall,
            "groundwater_context": gw_ctx,
            "kvk_disclaimer_en": kvk_disclaimer_en,
            "kvk_disclaimer_kn": kvk_disclaimer_kn,
            "inputs": {"taluk": taluk_meta["taluk"], "season": season_key, "soil_type": soil_key, "irrigation": irr_key},
        }

    top_status = (
        "Suitable Candidate"
        if any(c["label"] == "Suitable Candidate" for c in shortlist)
        else "Conditional"
    )
    top_status_kn = "ಸೂಕ್ತ ಬೆಳೆ ಆಯ್ಕೆ" if top_status == "Suitable Candidate" else "ಷರತ್ತುಬದ್ಧ ಸೂಕ್ತತೆ"

    return {
        "supported": True,
        "district": "Belagavi",
        "taluk": taluk_meta["taluk"],
        "taluk_kn": taluk_meta["taluk_kn"],
        "agro_climatic_zone": zone,
        "taluk_classification_basis": taluk_meta["classification_basis"],
        "advisory_status": top_status,
        "advisory_status_kn": top_status_kn,
        "reason_en": None,
        "reason_kn": None,
        "candidates": shortlist,
        "rainfall_summary": rainfall,
        "groundwater_context": gw_ctx,
        "kvk_disclaimer_en": kvk_disclaimer_en,
        "kvk_disclaimer_kn": kvk_disclaimer_kn,
        "inputs": {"taluk": taluk_meta["taluk"], "season": season_key, "soil_type": soil_key, "irrigation": irr_key},
    }


def get_belagavi_metadata() -> dict:
    """Return Belagavi-only UI dropdown metadata (taluks, seasons, soils, irrigation options)."""
    return {
        "district": "Belagavi",
        "district_kn": "ಬೆಳಗಾವಿ",
        "taluks": list_belagavi_taluks(),
        "seasons": SEASON_OPTIONS,
        "soils": SOIL_OPTIONS,
        "irrigation_options": IRRIGATION_OPTIONS,
    }
