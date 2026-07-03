from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from parking_congestion.data import DEFAULT_DATASET_PATH, DEFAULT_MODEL_PATH, capacity_by_parking, load_parking_data, summarize_data
from parking_congestion.features import CATEGORICAL_FEATURES, NUMERIC_FEATURES, make_feature_frame


def build_pipeline(random_state: int = 42) -> Pipeline:
    preprocessor = ColumnTransformer(
        transformers=[
            ("categorical", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
            ("numeric", SimpleImputer(strategy="median"), NUMERIC_FEATURES),
        ]
    )
    model = RandomForestRegressor(
        n_estimators=160,
        max_depth=22,
        min_samples_leaf=2,
        random_state=random_state,
        n_jobs=-1,
    )
    return Pipeline([("preprocessor", preprocessor), ("model", model)])


def train_model(
    data_path: str | Path = DEFAULT_DATASET_PATH,
    model_path: str | Path = DEFAULT_MODEL_PATH,
    test_size: float = 0.2,
    random_state: int = 42,
) -> dict[str, object]:
    if not 0 < test_size < 0.8:
        raise ValueError("test_size must be between 0 and 0.8")

    data = load_parking_data(data_path)
    features = make_feature_frame(data)
    target = data["CongestionPercent"].astype(float)
    order = data["LastUpdated"].sort_values().index
    features = features.loc[order].reset_index(drop=True)
    target = target.loc[order].reset_index(drop=True)
    split_at = int(len(features) * (1 - test_size))
    split_at = min(max(split_at, 1), len(features) - 1)

    x_train = features.iloc[:split_at]
    y_train = target.iloc[:split_at]
    x_test = features.iloc[split_at:]
    y_test = target.iloc[split_at:]

    pipeline = build_pipeline(random_state=random_state)
    pipeline.fit(x_train, y_train)

    predictions = np.clip(pipeline.predict(x_test), 0, 100)
    metrics = {
        "mae": float(mean_absolute_error(y_test, predictions)),
        "rmse": float(np.sqrt(mean_squared_error(y_test, predictions))),
        "r2": float(r2_score(y_test, predictions)),
        "train_rows": int(len(x_train)),
        "test_rows": int(len(x_test)),
    }
    metadata = {
        "created_at": datetime.now(timezone.utc).isoformat(),
        "dataset_path": str(Path(data_path).resolve()),
        "model_type": "RandomForestRegressor",
        "target": "CongestionPercent",
        "features": list(features.columns),
        "metrics": metrics,
        "data": summarize_data(data),
        "capacity_by_parking": capacity_by_parking(data),
    }
    package = {"model": pipeline, "metadata": metadata}
    output = Path(model_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(package, output)
    return {"model_path": str(output.resolve()), "metrics": metrics, "metadata": metadata}
