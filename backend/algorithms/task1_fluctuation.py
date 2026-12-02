"""
algorithms/task1_fluctuation.py — JalDrishti
Task 1: Analyze Real-Time Water Level Fluctuations

Computes:
  - Rate of rise/fall per hour, day, week
  - Moving average trend (7-day)
  - Anomaly detection (sudden drops = over-extraction signal)
  - Seasonal pattern classification (pre/post monsoon)

Called by: app/services/analytics.py
"""

import logging
from datetime import datetime, timedelta
from typing import Optional

import numpy as np
import pandas as pd

log = logging.getLogger("jaldrishti.task1")

# ── Constants ──────────────────────────────────────────────────────────────────
SUDDEN_DROP_THRESHOLD_M  = 2.0    # metres drop in one hour = over-extraction signal
MOVING_AVG_WINDOW_DAYS   = 7      # 7-day moving average window
READINGS_PER_HOUR        = 4      # 15-min interval = 4 readings/hr
READINGS_PER_DAY         = 96     # 4 * 24
READINGS_PER_WEEK        = 672    # 4 * 24 * 7

# Monsoon season definitions (India standard)
PRE_MONSOON_MONTHS  = [3, 4, 5, 6]     # Mar–Jun
MONSOON_MONTHS      = [7, 8, 9]        # Jul–Sep
POST_MONSOON_MONTHS = [10, 11]         # Oct–Nov
WINTER_MONTHS       = [12, 1, 2]       # Dec–Feb


# ═══════════════════════════════════════════════════════════════
# MAIN ANALYSIS FUNCTION
# ═══════════════════════════════════════════════════════════════

def analyze_fluctuations(
    readings_df: pd.DataFrame,
    station_id: str,
) -> dict:
    """
    Full Task 1 analysis for a single station.

    Args:
        readings_df : DataFrame with columns:
                      station_id, timestamp, water_level_m,
                      data_quality_flag, is_anomaly
        station_id  : Station to analyse

    Returns dict with keys:
        station_id, rate_per_hour, rate_per_day, rate_per_week, rate_status,
        trend_7day, current_level_m, anomalies, seasonal_phase,
        moving_average, status, summary
    """
    df = readings_df[readings_df["station_id"] == station_id].copy()

    if df.empty:
        log.warning(f"No readings found for station {station_id}")
        return _empty_result(station_id, "No data available")

    df["timestamp"] = pd.to_datetime(df["timestamp"], utc=True, errors="coerce")
    df = df.dropna(subset=["timestamp"]).sort_values("timestamp").reset_index(drop=True)
    df["data_quality_flag"] = df["data_quality_flag"].fillna("G")
    df = df[~df["data_quality_flag"].isin({"E", "M", "X", "Bad", "BAD"})]

    if len(df) < 2:
        return _empty_result(station_id, "Insufficient readings")

    current_level = float(df["water_level_m"].iloc[-1])
    current_time  = df["timestamp"].iloc[-1]

    # Compute all metrics
    rates          = _compute_rates(df)
    trend          = _compute_trend(df)
    moving_avg     = _compute_moving_average(df)
    anomalies      = _detect_anomalies(df)
    seasonal_phase = _get_seasonal_phase(current_time)
    status         = _classify_trend_status(rates["per_day"], trend["direction"])

    result = {
        "station_id":      station_id,
        "current_level_m": round(current_level, 3),
        "as_of":           current_time.isoformat(),
        "rate_per_hour":   rates["per_hour"],
        "rate_per_day":    rates["per_day"],
        "rate_per_week":   rates["per_week"],
        "rate_status":     rates["rate_status"],
        "trend_direction": trend["direction"],       # "rising" | "falling" | "stable" | "unknown"
        "trend_magnitude": trend["magnitude"],       # absolute change over 7 days
        "moving_average":  moving_avg,
        "anomalies":       anomalies,
        "seasonal_phase":  seasonal_phase,
        "status":          status,
        "total_readings":  len(df),
        "summary":         _build_summary(station_id, current_level, rates, trend, anomalies),
    }

    rate_log = f"{rates['per_day']:+.3f}m/day" if rates["per_day"] is not None else "insufficient_cadence"
    log.info(
        f"Task1 [{station_id}] level={current_level}m "
        f"rate={rate_log} trend={trend['direction']}"
    )
    return result


# ═══════════════════════════════════════════════════════════════
# RATE OF CHANGE
# ═══════════════════════════════════════════════════════════════

def _compute_rates(df: pd.DataFrame) -> dict:
    """
    Compute elapsed-time-normalized rate of water level change per hour, day, week.
    Positive = level rising (water table deepening — worsening)
    Negative = level falling (water table rising — improving)

    Returns None for any window whose actual UTC observation span is too sparse
    or missing observations within the trailing time horizon.
    """
    ts = pd.to_datetime(df["timestamp"], utc=True, errors="coerce")
    valid = df.assign(_ts=ts).dropna(subset=["_ts"]).sort_values("_ts")
    if len(valid) < 2:
        return {
            "per_hour": None,
            "per_day": None,
            "per_week": None,
            "rate_status": "insufficient_cadence",
        }

    end_ts = valid["_ts"].iloc[-1]

    def _rate_over_elapsed(window_hours: float, min_span_hours: float, unit_hours: float) -> Optional[float]:
        cutoff = end_ts - pd.Timedelta(hours=window_hours)
        recent = valid[valid["_ts"] >= cutoff]
        if len(recent) < 2:
            return None
        elapsed_hours = (recent["_ts"].iloc[-1] - recent["_ts"].iloc[0]).total_seconds() / 3600.0
        if elapsed_hours < min_span_hours:
            return None
        level_change = (
            float(recent["water_level_m"].iloc[-1])
            - float(recent["water_level_m"].iloc[0])
        )
        return round(level_change / (elapsed_hours / unit_hours), 4)

    per_hour = _rate_over_elapsed(window_hours=1.5, min_span_hours=0.25, unit_hours=1.0)
    per_day = _rate_over_elapsed(window_hours=24.0, min_span_hours=6.0, unit_hours=24.0)
    per_week = _rate_over_elapsed(window_hours=168.0, min_span_hours=24.0, unit_hours=168.0)

    computed_count = sum(v is not None for v in (per_hour, per_day, per_week))
    if computed_count == 3:
        rate_status = "computed"
    elif computed_count > 0:
        rate_status = "partial"
    else:
        rate_status = "insufficient_cadence"

    return {
        "per_hour": per_hour,
        "per_day": per_day,
        "per_week": per_week,
        "rate_status": rate_status,
    }


# ═══════════════════════════════════════════════════════════════
# TREND ANALYSIS
# ═══════════════════════════════════════════════════════════════

def _compute_trend(df: pd.DataFrame) -> dict:
    """
    Compute 7-day linear trend direction and magnitude using elapsed UTC days.
    """
    ts = pd.to_datetime(df["timestamp"], utc=True, errors="coerce")
    valid = df.assign(_ts=ts).dropna(subset=["_ts"]).sort_values("_ts")
    if len(valid) < 2:
        return {"direction": "unknown", "magnitude": 0.0, "slope": 0.0}

    cutoff = valid["_ts"].iloc[-1] - pd.Timedelta(days=7)
    window = valid[valid["_ts"] >= cutoff]
    if len(window) < 2:
        return {"direction": "unknown", "magnitude": 0.0, "slope": 0.0}

    x_days = (window["_ts"] - window["_ts"].iloc[0]).dt.total_seconds().to_numpy() / 86400.0
    if float(x_days[-1]) < 1.0:
        return {"direction": "unknown", "magnitude": 0.0, "slope": 0.0}

    y = window["water_level_m"].astype(float).to_numpy()

    # Linear regression directly on elapsed days gives m/day even with irregular spacing
    slope_per_day = float(np.polyfit(x_days, y, 1)[0])

    if slope_per_day > 0.05:
        direction = "rising"      # water table deepening (bad)
    elif slope_per_day < -0.05:
        direction = "falling"     # water table recovering (good)
    else:
        direction = "stable"

    magnitude = round(abs(slope_per_day * 7), 3)   # total change over 7 days

    return {
        "direction": direction,
        "magnitude": magnitude,
        "slope":     round(slope_per_day, 5),
    }


# ═══════════════════════════════════════════════════════════════
# MOVING AVERAGE
# ═══════════════════════════════════════════════════════════════

def _compute_moving_average(df: pd.DataFrame) -> list[dict]:
    df = df.copy()
    df["moving_avg_7d"] = (
        df["water_level_m"]
        .rolling(window=READINGS_PER_WEEK, min_periods=READINGS_PER_DAY)
        .mean()
        .round(3)
    )

    # FIX — convert to UTC and remove tz before resampling
    ts = pd.to_datetime(df["timestamp"]).dt.tz_convert("UTC").dt.tz_localize(None)
    df = df.copy()
    df["timestamp"] = ts

    daily = (
        df.set_index("timestamp")
        .resample("D")["water_level_m"]
        .mean()
        .round(3)
        .dropna()
        .tail(30)
        .reset_index()
    )

    return [
        {
            "date":        row["timestamp"].strftime("%Y-%m-%d"),
            "avg_level_m": round(row["water_level_m"], 3),
        }
        for _, row in daily.iterrows()
    ]


# ═══════════════════════════════════════════════════════════════
# ANOMALY DETECTION
# ═══════════════════════════════════════════════════════════════

def _detect_anomalies(df: pd.DataFrame) -> list[dict]:
    """
    Detect anomalous readings:
      1. Sudden drops > SUDDEN_DROP_THRESHOLD_M in one hour
         → likely over-extraction event
      2. Statistical spikes already flagged by clean_data.py
         (is_anomaly = True)
    Returns list of anomaly events with timestamp and reason.
    """
    anomalies = []

    # Sudden drops (over-extraction signal)
    hourly = df.set_index("timestamp").resample("h")["water_level_m"].mean().reset_index()
    hourly["diff"] = hourly["water_level_m"].diff()
    drops = hourly[hourly["diff"].abs() > SUDDEN_DROP_THRESHOLD_M]

    for _, row in drops.iterrows():
        anomalies.append({
            "timestamp":  row["timestamp"].isoformat(),
            "type":       "sudden_drop",
            "magnitude_m": round(float(row["diff"]), 3),
            "reason":     f"Water level rose {round(float(row['diff']), 2)}m in 1 hour — possible over-extraction",
        })

    # Statistical anomalies from cleaning pipeline
    if "is_anomaly" in df.columns:
        stat_anomalies = df[df["is_anomaly"] == True]
        for _, row in stat_anomalies.iterrows():
            anomalies.append({
                "timestamp":   pd.Timestamp(row["timestamp"]).isoformat(),
                "type":        "statistical",
                "magnitude_m": round(float(row["water_level_m"]), 3),
                "reason":      row.get("anomaly_reason", "statistical_anomaly"),
            })

    # Sort by timestamp descending, return most recent 20
    anomalies = sorted(anomalies, key=lambda x: x["timestamp"], reverse=True)[:20]
    return anomalies


# ═══════════════════════════════════════════════════════════════
# SEASONAL PHASE
# ═══════════════════════════════════════════════════════════════

def _get_seasonal_phase(dt: datetime) -> str:
    """Return current seasonal phase based on Indian monsoon calendar."""
    month = dt.month if hasattr(dt, "month") else pd.Timestamp(dt).month
    if month in PRE_MONSOON_MONTHS:
        return "pre_monsoon"
    elif month in MONSOON_MONTHS:
        return "monsoon"
    elif month in POST_MONSOON_MONTHS:
        return "post_monsoon"
    else:
        return "winter"


# ═══════════════════════════════════════════════════════════════
# STATUS CLASSIFIER
# ═══════════════════════════════════════════════════════════════

def _classify_trend_status(rate_per_day: Optional[float], direction: str) -> str:
    """
    Classify the trend as one of four status levels, or insufficient_cadence when
    daily elapsed-time rate cannot be computed from sparse data.
    """
    if rate_per_day is None or direction == "unknown":
        return "insufficient_cadence"
    if direction == "rising" and rate_per_day > 0.5:
        return "critical_depletion"
    elif direction == "rising" and rate_per_day > 0.1:
        return "moderate_depletion"
    elif direction == "stable":
        return "stable"
    elif direction == "falling":
        return "recovering"
    else:
        return "stable"


# ═══════════════════════════════════════════════════════════════
# BATCH ANALYSIS (all stations)
# ═══════════════════════════════════════════════════════════════

def analyze_all_stations(readings_df: pd.DataFrame) -> list[dict]:
    """
    Run Task 1 analysis for all stations in the DataFrame.
    Returns a list of result dicts, one per station.
    """
    station_ids = readings_df["station_id"].unique().tolist()
    log.info(f"Task 1 batch analysis — {len(station_ids)} stations")

    results = []
    for sid in station_ids:
        try:
            result = analyze_fluctuations(readings_df, sid)
            results.append(result)
        except Exception as e:
            log.error(f"Task1 failed for {sid}: {e}")
            results.append(_empty_result(sid, str(e)))

    return results


# ═══════════════════════════════════════════════════════════════
# HELPERS
# ═══════════════════════════════════════════════════════════════

def _build_summary(
    station_id: str,
    current_level: float,
    rates: dict,
    trend: dict,
    anomalies: list,
) -> str:
    direction_word = {
        "rising":  "deepening (worsening)",
        "falling": "recovering (improving)",
        "stable":  "stable",
    }.get(trend["direction"], "stable")

    anomaly_note = (
        f" {len(anomalies)} anomalous event(s) detected."
        if anomalies else ""
    )

    if rates["per_day"] is None:
        return (
            f"Station {station_id}: current water level {current_level}m. "
            f"Sub-daily rate unavailable due to sparse observation cadence.{anomaly_note}"
        )

    return (
        f"Station {station_id}: current water level {current_level}m. "
        f"Level is {direction_word} at {abs(rates['per_day']):.3f}m/day. "
        f"7-day change: {trend['magnitude']:.3f}m.{anomaly_note}"
    )


def _empty_result(station_id: str, reason: str) -> dict:
    return {
        "station_id":      station_id,
        "current_level_m": None,
        "as_of":           None,
        "rate_per_hour":   None,
        "rate_per_day":    None,
        "rate_per_week":   None,
        "rate_status":     "insufficient_cadence",
        "trend_direction": "unknown",
        "trend_magnitude": 0.0,
        "moving_average":  [],
        "anomalies":       [],
        "seasonal_phase":  "unknown",
        "status":          "no_data",
        "total_readings":  0,
        "summary":         reason,
    }