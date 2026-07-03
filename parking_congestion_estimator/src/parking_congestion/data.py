from __future__ import annotations

import os
import shutil
import tempfile
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd

PROJECT_ROOT = Path(os.environ.get("PARKING_CONGESTION_HOME", Path.cwd())).resolve()
DEFAULT_DATASET_PATH = PROJECT_ROOT / "data" / "dataset.csv"
DEFAULT_MODEL_PATH = PROJECT_ROOT / "models" / "parking_congestion.joblib"
DATASET_URLS = [
    "https://archive.ics.uci.edu/static/public/482/parking+birmingham.zip",
    "https://archive.ics.uci.edu/static/public/482/parking%2Bbirmingham.zip",
]
REQUIRED_COLUMNS = {"SystemCodeNumber", "Capacity", "Occupancy", "LastUpdated"}


def download_dataset(output_path: str | Path = DEFAULT_DATASET_PATH, force: bool = False) -> Path:
    output = Path(output_path)
    if output.exists() and not force:
        return output

    output.parent.mkdir(parents=True, exist_ok=True)
    last_error: Exception | None = None

    with tempfile.TemporaryDirectory() as temp_dir_name:
        temp_dir = Path(temp_dir_name)
        archive_path = temp_dir / "parking_birmingham.zip"

        for url in DATASET_URLS:
            try:
                request = urllib.request.Request(url, headers={"User-Agent": "parking-congestion-estimator/0.1"})
                with urllib.request.urlopen(request, timeout=60) as response:
                    with archive_path.open("wb") as archive_file:
                        shutil.copyfileobj(response, archive_file)
                break
            except (urllib.error.URLError, TimeoutError, OSError) as error:
                last_error = error
        else:
            raise RuntimeError(f"Could not download dataset: {last_error}") from last_error

        with zipfile.ZipFile(archive_path) as archive:
            csv_members = [name for name in archive.namelist() if name.lower().endswith(".csv")]
            if not csv_members:
                raise RuntimeError("Downloaded archive does not contain a CSV file")
            extracted_path = Path(archive.extract(csv_members[0], temp_dir))
            shutil.copyfile(extracted_path, output)

    return output


def ensure_dataset(path: str | Path = DEFAULT_DATASET_PATH) -> Path:
    dataset_path = Path(path)
    if dataset_path.exists():
        return dataset_path
    return download_dataset(dataset_path)


def load_parking_data(path: str | Path) -> pd.DataFrame:
    frame = pd.read_csv(path)
    missing = REQUIRED_COLUMNS.difference(frame.columns)
    if missing:
        missing_text = ", ".join(sorted(missing))
        raise ValueError(f"Dataset is missing required columns: {missing_text}")

    data = frame.loc[:, ["SystemCodeNumber", "Capacity", "Occupancy", "LastUpdated"]].copy()
    data["SystemCodeNumber"] = data["SystemCodeNumber"].astype(str).str.strip()
    data["Capacity"] = pd.to_numeric(data["Capacity"], errors="coerce")
    data["Occupancy"] = pd.to_numeric(data["Occupancy"], errors="coerce")
    data["LastUpdated"] = pd.to_datetime(data["LastUpdated"], errors="coerce")
    data = data.dropna(subset=["SystemCodeNumber", "Capacity", "Occupancy", "LastUpdated"])
    data = data[(data["SystemCodeNumber"] != "") & (data["Capacity"] > 0) & (data["Occupancy"] >= 0)]
    data["Occupancy"] = data[["Occupancy", "Capacity"]].min(axis=1)
    data["CongestionPercent"] = (data["Occupancy"] / data["Capacity"] * 100).clip(0, 100)
    data["Capacity"] = data["Capacity"].round().astype(int)
    data["Occupancy"] = data["Occupancy"].round().astype(int)
    data = data.sort_values("LastUpdated").reset_index(drop=True)

    if data.empty:
        raise ValueError("Dataset has no usable rows after cleaning")

    return data


def capacity_by_parking(data: pd.DataFrame) -> dict[str, int]:
    capacities = {}
    for parking_id, values in data.groupby("SystemCodeNumber")["Capacity"]:
        modes = values.mode()
        value = modes.iloc[0] if not modes.empty else values.median()
        capacities[str(parking_id)] = int(round(float(value)))
    return dict(sorted(capacities.items()))


def summarize_data(data: pd.DataFrame) -> dict[str, object]:
    capacities = capacity_by_parking(data)
    return {
        "rows": int(len(data)),
        "parking_count": int(data["SystemCodeNumber"].nunique()),
        "parking_ids": sorted(capacities),
        "capacity_by_parking": capacities,
        "time_min": data["LastUpdated"].min().isoformat(),
        "time_max": data["LastUpdated"].max().isoformat(),
        "mean_congestion_percent": float(np.round(data["CongestionPercent"].mean(), 4)),
    }
