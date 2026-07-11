from __future__ import annotations

import os
import threading
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from parking_congestion.data import DEFAULT_DATASET_PATH, DEFAULT_MODEL_PATH, ensure_dataset
from parking_congestion.predictor import predict_congestion
from parking_congestion.trainer import train_model


MODEL_PATH = Path(os.getenv("PARKING_CONGESTION_MODEL_PATH", DEFAULT_MODEL_PATH))
AUTO_TRAIN = os.getenv("CONGESTION_AUTO_TRAIN", "true").lower() in {
    "1",
    "true",
    "yes",
}
_training_state = {"running": False, "error": None}


class PredictionRequest(BaseModel):
    parking_id: str = Field(min_length=1, max_length=100)
    capacity: int = Field(gt=0, le=100000)
    when: str = Field(min_length=4, max_length=100)
    hours: int = Field(default=4, ge=1, le=24)
    interval_minutes: int = Field(default=60, ge=15, le=180)


def _prepare_model():
    if MODEL_PATH.exists() or _training_state["running"]:
        return
    _training_state.update({"running": True, "error": None})
    try:
        dataset_path = ensure_dataset(DEFAULT_DATASET_PATH)
        train_model(data_path=dataset_path, model_path=MODEL_PATH)
    except Exception as error:
        _training_state["error"] = str(error)
    finally:
        _training_state["running"] = False


@asynccontextmanager
async def lifespan(app: FastAPI):
    if AUTO_TRAIN and not MODEL_PATH.exists():
        threading.Thread(target=_prepare_model, daemon=True).start()
    yield


app = FastAPI(
    title="Smart Parking Congestion Estimator",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/health")
def health():
    return {
        "reachable": True,
        "ready": MODEL_PATH.exists(),
        "training": _training_state["running"],
        "error": _training_state["error"],
        "model_path": str(MODEL_PATH),
    }


@app.post("/predict")
def predict(request: PredictionRequest):
    if not MODEL_PATH.exists():
        if AUTO_TRAIN and not _training_state["running"]:
            threading.Thread(target=_prepare_model, daemon=True).start()
        message = "Congestion model is being prepared."
        if _training_state["error"]:
            message = f"Congestion model is not ready: {_training_state['error']}"
        raise HTTPException(status_code=503, detail=message)

    try:
        predictions = predict_congestion(
            parking_id=request.parking_id,
            capacity=request.capacity,
            when=request.when,
            hours=request.hours,
            interval_minutes=request.interval_minutes,
            model_path=MODEL_PATH,
        )
    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Congestion inference failed: {error}") from error

    return {"model_ready": True, "predictions": predictions}
