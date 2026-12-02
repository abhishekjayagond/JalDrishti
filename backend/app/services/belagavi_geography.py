"""
app/services/belagavi_geography.py — JalDrishti Final Phase
Validated Belagavi-only taluk registry, agro-climatic zone mappings,
and official CGWB taluk annual rainfall normals (where published).

Scope & Scientific Integrity Guardrails:
  - Strictly scoped to Belagavi district, Karnataka (15 official taluks).
  - Never assigns an unsupported/unknown taluk to an agro-climatic zone by guessing.
  - Preserves distinction between pre-2017 taluks directly listed in UAS Dharwad /
    KLE KVK / CGWB District Booklet tables and post-2017 taluks aligned via
    parent-taluk / NARP boundary jurisdiction.
  - Does NOT invent CGWB normal rainfall values for post-2017 taluks where
    separate long-term CGWB booklet normals have not been published.
"""

from typing import Optional

AGRO_CLIMATIC_ZONES = {
    "northern_dry": {
        "zone_id": "northern_dry",
        "zone_code": "Zone 3",
        "name_en": "Northern Dry Region",
        "name_kn": "ಉತ್ತರ ಒಣ ವಲಯ (ವಲಯ 3)",
        "narp_name": "Northern Dry Zone (Zone 3)",
        "rainfall_regime_en": "Arid to semi-arid, low and erratic unimodal rainfall (approx. 280–530 mm normal); prone to dry spells.",
        "rainfall_regime_kn": "ಕಡಿಮೆ ಮತ್ತು ಅನಿಶ್ಚಿತ ಮಳೆ ಬೀಳುವ ಒಣ ಪ್ರದೇಶ; ದೀರ್ಘ ಒಣ ದಿನಗಳ ಸಾಧ್ಯತೆ ಹೆಚ್ಚು.",
        "dominant_soils_en": "Medium to deep black soils (Vertisols) and red loamy patches.",
        "dominant_soils_kn": "ಮಧ್ಯಮದಿಂದ ಆಳವಾದ ಕಪ್ಪು ಮಣ್ಣು ಮತ್ತು ಕೆಂಪು ಗೋಡು ಮಣ್ಣು.",
        "reference": "UAS Dharwad NARP Zone 3 / ICAR-BIRDS KVK Tukkanatti (Gokak) / KLE KVK Mattikoppa",
    },
    "northern_transitional": {
        "zone_id": "northern_transitional",
        "zone_code": "Zone 8",
        "name_en": "Northern Transitional Region",
        "name_kn": "ಉತ್ತರ ಸಂಕ್ರಮಣ ವಲಯ (ವಲಯ 8)",
        "narp_name": "Northern Transitional Zone (Zone 8)",
        "rainfall_regime_en": "Sub-humid to semi-arid transitional climate with moderate bimodal rainfall (approx. 650–1,280 mm normal); supports double cropping.",
        "rainfall_regime_kn": "ಮಧ್ಯಮ ದ್ವಿ-ಋತು ಮಳೆ ಪ್ರದೇಶ; ಮಳೆಯಾಶ್ರಿತ ದ್ವಿಬೆಳೆ ಪದ್ಧತಿಗೆ ಸೂಕ್ತ.",
        "dominant_soils_en": "Red sandy/loamy soils and medium black soils.",
        "dominant_soils_kn": "ಕೆಂಪು ಮರಳು ಮಿಶ್ರಿತ ಗೋಡು ಮಣ್ಣು ಮತ್ತು ಮಧ್ಯಮ ಕಪ್ಪು ಮಣ್ಣು.",
        "reference": "UAS Dharwad NARP Zone 8 / KLE KVK Mattikoppa (Belagavi-II)",
    },
    "hilly": {
        "zone_id": "hilly",
        "zone_code": "Zone 9",
        "name_en": "Hilly Region",
        "name_kn": "ಮಲೆನಾಡು / ಗುಡ್ಡಗಾಡು ವಲಯ (ವಲಯ 9)",
        "narp_name": "Hilly Zone (Zone 9)",
        "rainfall_regime_en": "Heavy unimodal southwest monsoon rainfall along Western Ghats (approx. 1,850+ mm normal).",
        "rainfall_regime_kn": "ಪಶ್ಚಿಮ ಘಟ್ಟದ ಅಂಚಿನಲ್ಲಿ ಭಾರಿ ಮುಂಗಾರು ಮಳೆ ಬೀಳುವ ಪ್ರದೇಶ.",
        "dominant_soils_en": "Lateritic and deep red sandy/loamy soils with high drainage.",
        "dominant_soils_kn": "ಲ್ಯಾಟರೈಟ್ (ಜಂಬಿಟ್ಟಿಗೆ) ಮತ್ತು ಆಳವಾದ ಕೆಂಪು ಮರಳು ಮಿಶ್ರಿತ ಮಣ್ಣು.",
        "reference": "UAS Dharwad NARP Zone 9 / KLE KVK Mattikoppa / ICAR-CRIDA Belagavi Plan",
    },
}

# Official 15 Taluks of Belagavi District (Revenue Department, Karnataka)
# Documented Annual Normal (mm): CGWB Ground Water Information Booklet, Belgaum District, Karnataka
# (explicitly None for the 5 post-2017 newly carved taluks where CGWB booklet normals were not separately published)
BELAGAVI_TALUKS: dict[str, dict] = {
    "Athani": {
        "taluk": "Athani",
        "taluk_kn": "ಅಥಣಿ",
        "zone_id": "northern_dry",
        "aliases": ["athani", "athni"],
        "station_blocks": ["Athni", "Athani"],
        "gec_block_name": "Athni",
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 513.8,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Bailhongal": {
        "taluk": "Bailhongal",
        "taluk_kn": "ಬೈಲಹೊಂಗಲ",
        "zone_id": "northern_transitional",
        "aliases": ["bailhongal", "bylahongal", "bailahongala"],
        "station_blocks": ["Bailhongal", "Bylahongal"],
        "gec_block_name": "Bailhongal",
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 664.5,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Belagavi": {
        "taluk": "Belagavi",
        "taluk_kn": "ಬೆಳಗಾವಿ",
        "zone_id": "northern_transitional",
        "aliases": ["belagavi", "belgaum", "belagavi block"],
        "station_blocks": ["Belagavi", "Belagavi Block", "Belgaum"],
        "gec_block_name": "Belagavi",
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 1284.3,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Chikkodi": {
        "taluk": "Chikkodi",
        "taluk_kn": "ಚಿಕ್ಕೋಡಿ",
        "zone_id": "northern_transitional",
        "aliases": ["chikkodi", "chikodi"],
        "station_blocks": ["Chikodi", "Chikkodi"],
        "gec_block_name": "Chikkodi",
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 678.6,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Gokak": {
        "taluk": "Gokak",
        "taluk_kn": "ಗೋಕಾಕ",
        "zone_id": "northern_dry",
        "aliases": ["gokak"],
        "station_blocks": ["Gokak"],
        "gec_block_name": "Gokak",
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 507.6,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Hukkeri": {
        "taluk": "Hukkeri",
        "taluk_kn": "ಹುಕ್ಕೇರಿ",
        "zone_id": "northern_transitional",
        "aliases": ["hukkeri", "hukeri"],
        "station_blocks": ["Hukeri", "Hukkeri"],
        "gec_block_name": "Hukeri",
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 658.4,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Kagwad": {
        "taluk": "Kagwad",
        "taluk_kn": "ಕಾಗವಾಡ",
        "zone_id": "northern_dry",
        "aliases": ["kagwad", "kagawad"],
        "station_blocks": ["Kagwad", "Kagawad"],
        "gec_block_name": None,  # No independent pre-2017 CGWB assessment record in registry
        "classification_basis": "Post-2017 taluk carved from Athani; NARP Northern Dry Zone (Zone 3) boundary alignment",
        "parent_taluk": "Athani",
        "documented_annual_normal_mm": None,
        "normal_source": None,
    },
    "Khanapur": {
        "taluk": "Khanapur",
        "taluk_kn": "ಖಾನಾಪುರ",
        "zone_id": "hilly",
        "aliases": ["khanapur"],
        "station_blocks": ["Khanapur"],
        "gec_block_name": "Khanapur",
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 1859.1,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Kittur": {
        "taluk": "Kittur",
        "taluk_kn": "ಕಿತ್ತೂರು",
        "zone_id": "northern_transitional",
        "aliases": ["kittur"],
        "station_blocks": ["Kittur"],
        "gec_block_name": None,
        "classification_basis": "Post-2017 taluk carved from Bailhongal; NARP Northern Transitional Zone (Zone 8) boundary alignment",
        "parent_taluk": "Bailhongal",
        "documented_annual_normal_mm": None,
        "normal_source": None,
    },
    "Mudalagi": {
        "taluk": "Mudalagi",
        "taluk_kn": "ಮೂಡಲಗಿ",
        "zone_id": "northern_dry",
        "aliases": ["mudalagi", "mudalgi"],
        "station_blocks": ["Mudalagi", "Mudalgi"],
        "gec_block_name": None,
        "classification_basis": "Post-2017 taluk carved from Gokak; NARP Northern Dry Zone (Zone 3) boundary alignment",
        "parent_taluk": "Gokak",
        "documented_annual_normal_mm": None,
        "normal_source": None,
    },
    "Nippani": {
        "taluk": "Nippani",
        "taluk_kn": "ನಿಪ್ಪಾಣಿ",
        "zone_id": "northern_transitional",
        "aliases": ["nippani", "nipani"],
        "station_blocks": ["Nippani", "Nipani"],
        "gec_block_name": None,
        "classification_basis": "Post-2017 taluk carved from Chikkodi; verified via UAS Dharwad Agricultural Research Station, Nippani (Zone 8)",
        "parent_taluk": "Chikkodi",
        "documented_annual_normal_mm": None,
        "normal_source": None,
    },
    "Raibag": {
        "taluk": "Raibag",
        "taluk_kn": "ರಾಯಬಾಗ",
        "zone_id": "northern_dry",
        "aliases": ["raibag", "raybag"],
        "station_blocks": ["Raybag", "Raibag"],
        "gec_block_name": None,  # Not populated in current GEC-2015 registry table
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 491.7,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Ramdurg": {
        "taluk": "Ramdurg",
        "taluk_kn": "ರಾಮದುರ್ಗ",
        "zone_id": "northern_dry",
        "aliases": ["ramdurg", "ramadurg"],
        "station_blocks": ["Ramdurg", "Ramadurg"],
        "gec_block_name": "Ramdurg",
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 529.6,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Saundatti": {
        "taluk": "Saundatti",
        "taluk_kn": "ಸವದತ್ತಿ",
        "zone_id": "northern_dry",
        "aliases": ["saundatti", "savadathi", "savadatti", "soundatti", "parasgad"],
        "station_blocks": ["Savadathi", "Saundatti", "Savadatti", "Soundatti"],
        "gec_block_name": "Saundatti",
        "classification_basis": "Direct UAS Dharwad / KLE KVK Belagavi zone classification",
        "parent_taluk": None,
        "documented_annual_normal_mm": 503.6,
        "normal_source": "CGWB Ground Water Information Booklet, Belgaum District",
    },
    "Yaragatti": {
        "taluk": "Yaragatti",
        "taluk_kn": "ಯರಗಟ್ಟಿ",
        "zone_id": "northern_dry",
        "aliases": ["yaragatti"],
        "station_blocks": ["Yaragatti"],
        "gec_block_name": None,
        "classification_basis": "Post-2017 taluk carved from Saundatti; NARP Northern Dry Zone (Zone 3) boundary alignment",
        "parent_taluk": "Saundatti",
        "documented_annual_normal_mm": None,
        "normal_source": None,
    },
}

_ALIAS_INDEX: dict[str, str] = {}
for _canonical, _meta in BELAGAVI_TALUKS.items():
    for _alias in _meta["aliases"]:
        _ALIAS_INDEX[_alias.strip().lower()] = _canonical


def resolve_belagavi_taluk(taluk_name: Optional[str]) -> Optional[dict]:
    """
    Resolve an input taluk name to a validated Belagavi taluk record + zone info.
    Returns None for any unrecognized or out-of-district taluk (never guesses).
    """
    if not taluk_name or not str(taluk_name).strip():
        return None
    key = str(taluk_name).strip().lower()
    canonical = _ALIAS_INDEX.get(key)
    if not canonical:
        return None
    taluk_meta = dict(BELAGAVI_TALUKS[canonical])
    zone_meta = dict(AGRO_CLIMATIC_ZONES[taluk_meta["zone_id"]])
    taluk_meta["zone"] = zone_meta
    return taluk_meta


def list_belagavi_taluks() -> list[dict]:
    """Return metadata for all 15 supported Belagavi taluks sorted alphabetically."""
    out = []
    for name in sorted(BELAGAVI_TALUKS.keys()):
        meta = resolve_belagavi_taluk(name)
        if meta:
            out.append({
                "taluk": meta["taluk"],
                "taluk_kn": meta["taluk_kn"],
                "zone_id": meta["zone_id"],
                "zone_code": meta["zone"]["zone_code"],
                "zone_name_en": meta["zone"]["name_en"],
                "zone_name_kn": meta["zone"]["name_kn"],
                "classification_basis": meta["classification_basis"],
                "parent_taluk": meta["parent_taluk"],
                "documented_annual_normal_mm": meta["documented_annual_normal_mm"],
                "normal_source": meta["normal_source"],
            })
    return out
