from __future__ import annotations

from pathlib import Path

import joblib
import numpy as np

from parking_congestion.data import DEFAULT_MODEL_PATH
from parking_congestion.features import make_prediction_frame


def load_model_package(model_path: str | Path = DEFAULT_MODEL_PATH) -> dict[str, object]:
    path = Path(model_path)
    if not path.exists():
        raise FileNotFoundError(f"Model file not found: {path}")
    package = joblib.load(path)
    if not isinstance(package, dict) or "model" not in package or "metadata" not in package:
        raise ValueError("Invalid model package")
    return package


def congestion_level(value: float) -> str:
    if value < 35:
        return "low"
    if value < 70:
        return "medium"
    if value < 90:
        return "high"
    return "very_high"


def resolve_capacity(metadata: dict[str, object], parking_id: str, capacity: int | None) -> int:
    if capacity is not None:
        if capacity <= 0:
            raise ValueError("Capacity must be greater than zero")
        return int(capacity)

    capacities = metadata.get("capacity_by_parking", {})
    if isinstance(capacities, dict) and parking_id in capacities:
        return int(capacities[parking_id])

    raise ValueError("Capacity is required for unknown parking ids")


def predict_congestion(
    parking_id: str,
    when: str,
    capacity: int | None = None,
    hours: int = 1,
    interval_minutes: int = 60,
    model_path: str | Path = DEFAULT_MODEL_PATH,
) -> list[dict[str, object]]:
    package = load_model_package(model_path)
    metadata = package["metadata"]
    model = package["model"]
    resolved_capacity = resolve_capacity(metadata, str(parking_id), capacity)
    features, timestamps = make_prediction_frame(
        parking_id=str(parking_id),
        capacity=resolved_capacity,
        start=when,
        periods=hours,
        interval_minutes=interval_minutes,
    )
    values = np.clip(model.predict(features), 0, 100)
    results = []

    for timestamp, value in zip(timestamps, values):
        percent = float(round(float(value), 2))
        occupied = int(round(resolved_capacity * percent / 100))
        results.append(
            {
                "parking_id": str(parking_id),
                "datetime": timestamp.isoformat(sep=" "),
                "capacity": int(resolved_capacity),
                "congestion_percent": percent,
                "estimated_occupied_spaces": occupied,
                "estimated_free_spaces": max(int(resolved_capacity) - occupied, 0),
                "level": congestion_level(percent),
            }
        )

    return results


def list_known_parkings(model_path: str | Path = DEFAULT_MODEL_PATH) -> list[dict[str, object]]:
    package = load_model_package(model_path)
    capacities = package["metadata"].get("capacity_by_parking", {})
    if not isinstance(capacities, dict):
        return []
    return [{"parking_id": str(parking_id), "capacity": int(capacity)} for parking_id, capacity in sorted(capacities.items())]
