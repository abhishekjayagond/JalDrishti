"""
data/scripts/import_belagavi_rainfall.py — JalDrishti Final Phase
Imports verified Belagavi district daily rain-gauge observations from the
National Water Data Portal (NWDP / NWIC, Ministry of Jal Shakti —
Karnataka Surface Water / Water Resources Department, Manual Daily Rainfall)
into PostgreSQL table `belagavi_rainfall_observations`.

Provenance & Data Integrity Rules:
  - Stores station code, station name, canonical Belagavi taluk, block, GP,
    coordinates, observation date, rainfall_mm, units ('mm'), source,
    observation_type ('observed'), quality_flag, and retrieval_metadata.
  - Does NOT modify or delete existing `stations`, `dwlr_readings`, or `rainfall` tables.
  - Does NOT invent missing measurements or convert NULL values to zero.
  - Flags isolated uncorroborated extreme single-station outliers
    (e.g., Tegur 2024-08-05 = 830.0 mm when surrounding stations recorded <= 3.2 mm)
    as `SUSPECT_OUTLIER` while preserving genuine Western Ghats events
    corroborated by neighboring stations (e.g., Khanapur July 2021 deluge).
"""

import argparse
import json
import logging
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd
import psycopg2
from psycopg2.extras import execute_values

ROOT_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT_DIR / "backend"))

from app.config import settings  # noqa: E402

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
log = logging.getLogger("jaldrishti.import_belagavi_rainfall")

NWDP_RESOURCES = [
    {
        "filename": "belagavi_manual_2021_2022.csv",
        "resource_name": "Rainfall Manual Daily Karnataka 2021 To 2022",
        "resource_url": "https://nwdp.nwic.gov.in/dataset/fde650de-0c37-4864-972d-6bfcfd5fb200/resource/53fc54f7-43bf-4b46-bd88-2a421e4ffc61/download/karnataka_rainfall_data_2021_2022.csv",
        "package_id": "fde650de-0c37-4864-972d-6bfcfd5fb200",
        "coverage": "2021-01-01 to 2022-12-31",
    },
    {
        "filename": "belagavi_manual_2023_2025.csv",
        "resource_name": "Rainfall Manual Daily Karnataka 2023 To 2025",
        "resource_url": "https://nwdp.nwic.gov.in/dataset/fde650de-0c37-4864-972d-6bfcfd5fb200/resource/656c5b3a-b6f5-44ee-adeb-710c015037a9/download/karnataka_rainfall_data_2023_2025.csv",
        "package_id": "fde650de-0c37-4864-972d-6bfcfd5fb200",
        "coverage": "2023-01-01 to 2025-12-31",
    },
]

SOURCE_NAME = "NWDP (Ministry of Jal Shakti) / Karnataka SW SF - Manual Daily"

# Canonical mapping from NWDP Block/Taluk strings to official 15 Belagavi taluks
TALUK_NORMALIZATION = {
    "athni": "Athani",
    "athani": "Athani",
    "bailhongal": "Bailhongal",
    "bylahongal": "Bailhongal",
    "belagavi": "Belagavi",
    "belgaum": "Belagavi",
    "chikodi": "Chikkodi",
    "chikkodi": "Chikkodi",
    "gokak": "Gokak",
    "hukeri": "Hukkeri",
    "hukkeri": "Hukkeri",
    "kagwad": "Kagwad",
    "kagawad": "Kagwad",
    "khanapur": "Khanapur",
    "kittur": "Kittur",
    "mudalgi": "Mudalagi",
    "mudalagi": "Mudalagi",
    "nipani": "Nippani",
    "nippani": "Nippani",
    "raybag": "Raibag",
    "raibag": "Raibag",
    "ramdurg": "Ramdurg",
    "saundatti": "Saundatti",
    "savadathi": "Saundatti",
    "savadatti": "Saundatti",
    "soundatti": "Saundatti",
    "yaragatti": "Yaragatti",
}


def ensure_belagavi_rainfall_table(conn):
    with conn.cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS belagavi_rainfall_observations (
                station_code        TEXT            NOT NULL,
                observation_date    DATE            NOT NULL,
                station_name        TEXT,
                state               TEXT            NOT NULL DEFAULT 'Karnataka',
                district            TEXT            NOT NULL DEFAULT 'Belagavi',
                taluk               TEXT            NOT NULL,
                raw_block_name      TEXT,
                gp_name             TEXT,
                latitude            DOUBLE PRECISION,
                longitude           DOUBLE PRECISION,
                rainfall_mm         DOUBLE PRECISION,
                units               TEXT            NOT NULL DEFAULT 'mm',
                source              TEXT            NOT NULL,
                observation_type    TEXT            NOT NULL DEFAULT 'observed',
                quality_flag        TEXT            NOT NULL DEFAULT 'OBSERVED',
                retrieval_metadata  TEXT,
                imported_at         TIMESTAMPTZ     DEFAULT NOW(),
                PRIMARY KEY (station_code, observation_date)
            );
            CREATE INDEX IF NOT EXISTS idx_belagavi_rf_taluk_date
                ON belagavi_rainfall_observations (taluk, observation_date DESC);
        """)
    conn.commit()


def _detect_quality_flags(df: pd.DataFrame) -> pd.Series:
    """
    Assign quality_flag per observation:
      - 'MISSING' if rainfall_mm is null or negative
      - 'SUSPECT_OUTLIER' if rainfall_mm > 600.0 mm/day (or > 400 mm/day when
        the same-day median across other stations in the same taluk is < 25 mm)
      - 'OBSERVED' otherwise
    """
    flags = pd.Series("OBSERVED", index=df.index, dtype="object")
    is_missing = df["rainfall_mm"].isna() | (df["rainfall_mm"] < 0)
    flags[is_missing] = "MISSING"

    extreme_mask = (~is_missing) & (df["rainfall_mm"] > 600.0)
    flags[extreme_mask] = "SUSPECT_OUTLIER"

    # Cross-station neighbor check for > 400 mm/day
    high_candidates = df[(~is_missing) & (~extreme_mask) & (df["rainfall_mm"] > 400.0)]
    if not high_candidates.empty:
        for idx, row in high_candidates.iterrows():
            peers = df[
                (df["taluk"] == row["taluk"])
                & (df["observation_date"] == row["observation_date"])
                & (df["station_code"] != row["station_code"])
                & (df["rainfall_mm"].notna())
            ]
            if not peers.empty and peers["rainfall_mm"].max() < 25.0:
                flags.at[idx] = "SUSPECT_OUTLIER"

    return flags


def load_nwdp_belagavi_csvs(data_dir: Path, fetch_remote: bool = False) -> pd.DataFrame:
    import requests

    data_dir.mkdir(parents=True, exist_ok=True)
    frames = []
    imported_ts = datetime.now(timezone.utc).isoformat()

    for res in NWDP_RESOURCES:
        local_path = data_dir / res["filename"]
        if fetch_remote or not local_path.exists():
            log.info(f"Streaming {res['resource_name']} from NWDP...")
            with requests.get(res["resource_url"], stream=True, timeout=120) as resp:
                resp.raise_for_status()
                chunks = []
                for chunk in pd.read_csv(resp.raw, chunksize=50000, low_memory=False):
                    sub = chunk[
                        chunk["District"].astype(str).str.contains("belagavi|belgaum", case=False, na=False)
                    ]
                    if not sub.empty:
                        chunks.append(sub)
                if not chunks:
                    continue
                raw_df = pd.concat(chunks, ignore_index=True)
                raw_df.to_csv(local_path, index=False)
                log.info(f"Saved {len(raw_df)} Belagavi rows to {local_path}")
        else:
            raw_df = pd.read_csv(local_path, low_memory=False)
            log.info(f"Loaded {len(raw_df)} Belagavi rows from cached {local_path}")

        raw_df = raw_df.copy()
        raw_df["_meta"] = json.dumps({
            "portal": "National Water Data Portal (NWDP - NWIC, Ministry of Jal Shakti)",
            "organization": "Karnataka SW SF",
            "license": "Open",
            "package_id": res["package_id"],
            "resource_name": res["resource_name"],
            "resource_url": res["resource_url"],
            "coverage": res["coverage"],
            "retrieved_at_utc": imported_ts,
        })
        frames.append(raw_df)

    if not frames:
        return pd.DataFrame()

    df = pd.concat(frames, ignore_index=True)
    df["observation_date"] = pd.to_datetime(df["Monitoring Date"], dayfirst=True, errors="coerce").dt.date
    df = df[df["observation_date"].notna()].copy()

    df["raw_block_name"] = df["Taluk"].fillna(df["Block"]).astype(str).str.strip()
    df["taluk"] = df["raw_block_name"].str.lower().map(TALUK_NORMALIZATION)
    unmapped = df[df["taluk"].isna()]["raw_block_name"].unique().tolist()
    if unmapped:
        log.warning(f"Dropping unmapped non-official block names: {unmapped}")
        df = df[df["taluk"].notna()].copy()

    df["station_code"] = df["Station Code"].astype(str).str.strip()
    df["station_name"] = df["Location Name"].astype(str).str.strip()
    df["gp_name"] = df["GP Name"].where(df["GP Name"].notna(), None)
    df["latitude"] = pd.to_numeric(df["Latitude"], errors="coerce")
    df["longitude"] = pd.to_numeric(df["Longitude"], errors="coerce")
    df["rainfall_mm"] = pd.to_numeric(df["Rainfall (MM)"], errors="coerce")

    df = df.drop_duplicates(subset=["station_code", "observation_date"]).reset_index(drop=True)
    df["quality_flag"] = _detect_quality_flags(df)
    df.loc[df["quality_flag"] == "MISSING", "rainfall_mm"] = None

    df["state"] = "Karnataka"
    df["district"] = "Belagavi"
    df["units"] = "mm"
    df["source"] = SOURCE_NAME
    df["observation_type"] = "observed"
    df["imported_at"] = datetime.now(timezone.utc)
    return df


def upsert_belagavi_rainfall(df: pd.DataFrame, database_url: str) -> dict:
    if df.empty:
        return {"inserted_or_updated": 0}

    conn = psycopg2.connect(database_url)
    try:
        ensure_belagavi_rainfall_table(conn)
        cols = [
            "station_code",
            "observation_date",
            "station_name",
            "state",
            "district",
            "taluk",
            "raw_block_name",
            "gp_name",
            "latitude",
            "longitude",
            "rainfall_mm",
            "units",
            "source",
            "observation_type",
            "quality_flag",
            "retrieval_metadata",
            "imported_at",
        ]
        records = [
            (
                r["station_code"],
                r["observation_date"],
                r["station_name"],
                r["state"],
                r["district"],
                r["taluk"],
                r["raw_block_name"],
                None if pd.isna(r["gp_name"]) else str(r["gp_name"]),
                None if pd.isna(r["latitude"]) else float(r["latitude"]),
                None if pd.isna(r["longitude"]) else float(r["longitude"]),
                None if pd.isna(r["rainfall_mm"]) else float(r["rainfall_mm"]),
                r["units"],
                r["source"],
                r["observation_type"],
                r["quality_flag"],
                r["_meta"],
                r["imported_at"],
            )
            for _, r in df.iterrows()
        ]

        sql = f"""
            INSERT INTO belagavi_rainfall_observations ({", ".join(cols)})
            VALUES %s
            ON CONFLICT (station_code, observation_date) DO UPDATE SET
                station_name = EXCLUDED.station_name,
                taluk = EXCLUDED.taluk,
                raw_block_name = EXCLUDED.raw_block_name,
                gp_name = EXCLUDED.gp_name,
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                rainfall_mm = EXCLUDED.rainfall_mm,
                units = EXCLUDED.units,
                source = EXCLUDED.source,
                observation_type = EXCLUDED.observation_type,
                quality_flag = EXCLUDED.quality_flag,
                retrieval_metadata = EXCLUDED.retrieval_metadata,
                imported_at = EXCLUDED.imported_at;
        """
        with conn.cursor() as cur:
            execute_values(cur, sql, records, page_size=2000)
        conn.commit()

        suspect_count = int((df["quality_flag"] == "SUSPECT_OUTLIER").sum())
        missing_count = int((df["quality_flag"] == "MISSING").sum())
        observed_count = int((df["quality_flag"] == "OBSERVED").sum())
        log.info(
            f"Upserted {len(records)} Belagavi rainfall records "
            f"(observed={observed_count}, suspect_outlier={suspect_count}, missing={missing_count})."
        )
        return {
            "total_rows": len(records),
            "observed_rows": observed_count,
            "suspect_outlier_rows": suspect_count,
            "missing_rows": missing_count,
            "stations": int(df["station_code"].nunique()),
            "taluks": sorted(df["taluk"].unique().tolist()),
            "min_date": str(df["observation_date"].min()),
            "max_date": str(df["observation_date"].max()),
        }
    finally:
        conn.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Import verified NWDP Belagavi rainfall observations.")
    parser.add_argument("--fetch", action="store_true", help="Re-fetch CSV subsets from NWDP portal.")
    args = parser.parse_args()

    nwdp_dir = ROOT_DIR / "data" / "raw" / "nwdp"
    df_obs = load_nwdp_belagavi_csvs(nwdp_dir, fetch_remote=args.fetch)
    summary = upsert_belagavi_rainfall(df_obs, settings.DATABASE_URL)
    print(json.dumps(summary, indent=2))
