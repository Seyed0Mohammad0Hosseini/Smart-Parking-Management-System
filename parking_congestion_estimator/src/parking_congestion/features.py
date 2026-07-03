from __future__ import annotations

import math
from typing import Iterable

import pandas as pd

FEATURE_COLUMNS = [
    "SystemCodeNumber",
    "Capacity",
    "Month",
    "DayOfMonth",
    "DayOfWeek",
    "Hour",
    "Minute",
    "IsWeekend",
    "TimeSin",
    "TimeCos",
    "DayOfWeekSin",
    "DayOfWeekCos",
    "MonthSin",
    "MonthCos",
]

CATEGORICAL_FEATURES = ["SystemCodeNumber"]
NUMERIC_FEATURES = [name for name in FEATURE_COLUMNS if name not in CATEGORICAL_FEATURES]


def parse_timestamp(value: str | pd.Timestamp) -> pd.Timestamp:
    timestamp = pd.Timestamp(value)
    if pd.isna(timestamp):
        raise ValueError("Invalid datetime")
    if timestamp.tzinfo is not None:
        timestamp = timestamp.tz_convert(None)
    return timestamp


def add_time_features(frame: pd.DataFrame) -> pd.DataFrame:
    result = frame.copy()
    timestamps = pd.to_datetime(result["LastUpdated"], errors="coerce")
    if timestamps.isna().any():
        raise ValueError("Input contains invalid datetimes")

    result["Month"] = timestamps.dt.month.astype(int)
    result["DayOfMonth"] = timestamps.dt.day.astype(int)
    result["DayOfWeek"] = timestamps.dt.dayofweek.astype(int)
    result["Hour"] = timestamps.dt.hour.astype(int)
    result["Minute"] = timestamps.dt.minute.astype(int)
    result["IsWeekend"] = result["DayOfWeek"].isin([5, 6]).astype(int)

    minute_of_day = result["Hour"] * 60 + result["Minute"]
    result["TimeSin"] = (2 * math.pi * minute_of_day / 1440).map(math.sin)
    result["TimeCos"] = (2 * math.pi * minute_of_day / 1440).map(math.cos)
    result["DayOfWeekSin"] = (2 * math.pi * result["DayOfWeek"] / 7).map(math.sin)
    result["DayOfWeekCos"] = (2 * math.pi * result["DayOfWeek"] / 7).map(math.cos)
    result["MonthSin"] = (2 * math.pi * result["Month"] / 12).map(math.sin)
    result["MonthCos"] = (2 * math.pi * result["Month"] / 12).map(math.cos)

    return result


def make_feature_frame(frame: pd.DataFrame) -> pd.DataFrame:
    featured = add_time_features(frame)
    return featured.loc[:, FEATURE_COLUMNS].copy()


def make_prediction_frame(
    parking_id: str,
    capacity: int,
    start: str | pd.Timestamp,
    periods: int = 1,
    interval_minutes: int = 60,
) -> tuple[pd.DataFrame, list[pd.Timestamp]]:
    if periods < 1:
        raise ValueError("Periods must be at least 1")
    if interval_minutes < 1:
        raise ValueError("Interval minutes must be at least 1")
    if capacity <= 0:
        raise ValueError("Capacity must be greater than zero")

    start_timestamp = parse_timestamp(start)
    timestamps = [start_timestamp + pd.Timedelta(minutes=interval_minutes * index) for index in range(periods)]
    raw = pd.DataFrame(
        {
            "SystemCodeNumber": [str(parking_id)] * periods,
            "Capacity": [int(capacity)] * periods,
            "LastUpdated": timestamps,
        }
    )
    return make_feature_frame(raw), timestamps


def normalize_parking_ids(values: Iterable[str]) -> list[str]:
    return sorted({str(value).strip() for value in values if str(value).strip()})
