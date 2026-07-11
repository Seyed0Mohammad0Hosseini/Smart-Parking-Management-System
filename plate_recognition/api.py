from __future__ import annotations

import os
import re
import tempfile
import threading
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile

from detect import detect_plate, digits_only, letters_only, load_models


MODEL_PATH = Path(os.getenv("PLATE_MODEL_PATH", "models/plate_model.pt"))
MAX_IMAGE_BYTES = 10 * 1024 * 1024
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}

app = FastAPI(title="Smart Parking Plate Recognition", version="1.0.0")
_load_lock = threading.Lock()
_inference_lock = threading.Lock()
_engine = {"loaded": False, "model": None, "reader": None}


def _get_engine():
    if _engine["loaded"]:
        return _engine["model"], _engine["reader"]

    with _load_lock:
        if not _engine["loaded"]:
            model, reader = load_models(str(MODEL_PATH) if MODEL_PATH.exists() else None)
            _engine.update({"loaded": True, "model": model, "reader": reader})
    return _engine["model"], _engine["reader"]


def _to_persian_digits(value: str) -> str:
    return value.translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹"))


def _plate_parts(plate: dict) -> dict | None:
    if not plate.get("is_valid"):
        return None
    normalized = str(plate.get("normalized_text") or "")
    match = re.fullmatch(r"(\d{2})([^\W\d_])(\d{3})-(\d{2})", normalized)
    if match:
        two_digit, letter, three_digit, city_code = match.groups()
    else:
        raw_text = str(plate.get("text") or normalized)
        digits = digits_only(raw_text)
        letters = letters_only(raw_text)
        if len(digits) < 7 or not letters:
            return None
        two_digit, three_digit, city_code = digits[:2], digits[2:5], digits[-2:]
        letter = letters[0]

    return {
        "city_code": city_code,
        "three_digit": three_digit,
        "letter": letter,
        "two_digit": two_digit,
        "formatted_text": (
            f"ایران {_to_persian_digits(city_code)} - "
            f"{_to_persian_digits(three_digit)} {letter} {_to_persian_digits(two_digit)}"
        ),
    }


def _plate_suggestion(plate: dict) -> dict | None:
    if plate.get("is_valid"):
        return None

    segment_names = {
        "two_digit": "two_digit",
        "letter": "letter",
        "three_digit": "three_digit",
        "city_code": "city_code",
    }
    segments = plate.get("segments") or {}
    fields = {
        output_name: str((segments.get(segment_name) or {}).get("value") or "")
        for output_name, segment_name in segment_names.items()
    }
    field_confidences = {
        output_name: round(float(
            (segments.get(segment_name) or {}).get("confidence") or 0.0
        ), 4)
        for output_name, segment_name in segment_names.items()
    }

    normalized = str(plate.get("normalized_text") or "")
    match = re.fullmatch(r"(\d{2})([^\W\d_])(\d{3})-(\d{2})", normalized)
    if match:
        two_digit, letter, three_digit, city_code = match.groups()
        parsed_fields = {
            "two_digit": two_digit,
            "letter": letter,
            "three_digit": three_digit,
            "city_code": city_code,
        }
        for name, value in parsed_fields.items():
            if not fields[name]:
                fields[name] = value
                field_confidences[name] = round(
                    float(plate.get("ocr_confidence") or 0.0), 4
                )

    expected_lengths = {
        "two_digit": 2,
        "letter": 1,
        "three_digit": 3,
        "city_code": 2,
    }
    complete_fields = sum(
        len(fields[name]) == expected_length
        for name, expected_length in expected_lengths.items()
    )
    if any(fields.values()):
        display_text = (
            f"ایران {_to_persian_digits(fields['city_code'] or '؟؟')} - "
            f"{_to_persian_digits(fields['three_digit'] or '؟؟؟')} "
            f"{fields['letter'] or '؟'} "
            f"{_to_persian_digits(fields['two_digit'] or '؟؟')}"
        )
    else:
        display_text = normalized or str(plate.get("text") or "")
    if not display_text:
        return None

    return {
        "display_text": display_text,
        "raw_candidate": normalized or str(plate.get("text") or ""),
        "fields": fields,
        "field_confidences": field_confidences,
        "completeness": round(complete_fields / len(expected_lengths), 2),
        "overall_confidence": round(float(
            plate.get("ocr_confidence") or 0.0
        ), 4),
        "can_autofill": False,
        "reason": plate.get("validation_reason") or "low_confidence",
    }


def _select_primary_plate(plates: list[dict]) -> dict | None:
    return max(
        plates,
        key=lambda plate: (
            bool(plate.get("is_valid")),
            int(plate.get("crop_consensus_support") or 0),
            float((plate.get("suggestion") or {}).get("completeness") or 0),
            float(plate.get("ocr_confidence") or 0),
            float(plate.get("detection_confidence") or 0),
        ),
        default=None,
    )


@app.get("/health")
def health():
    return {
        "reachable": True,
        "ready": True,
        "engine_loaded": bool(_engine["loaded"]),
        "detector": "yolo_easyocr" if MODEL_PATH.exists() else "opencv_easyocr",
        "model_file_present": MODEL_PATH.exists(),
    }


@app.post("/predict")
async def predict(image: UploadFile = File(...)):
    if image.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Image must be JPG, PNG, or WEBP.")

    contents = await image.read(MAX_IMAGE_BYTES + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded image is empty.")
    if len(contents) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image is larger than 10 MB.")

    suffix = Path(image.filename or "plate.jpg").suffix or ".jpg"
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as temp_file:
            temp_file.write(contents)
            temp_path = temp_file.name

        model, reader = _get_engine()
        if reader is None:
            raise HTTPException(status_code=503, detail="EasyOCR could not be initialized.")

        with _inference_lock:
            plates = detect_plate(temp_path, model, reader)
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Plate inference failed: {error}") from error
    finally:
        if temp_path:
            Path(temp_path).unlink(missing_ok=True)

    enriched = []
    for plate in plates:
        parts = _plate_parts(plate)
        suggestion = _plate_suggestion(plate)
        enriched.append(
            {
                **plate,
                "parts": parts,
                "formatted_text": parts["formatted_text"] if parts else None,
                "suggestion": suggestion,
            }
        )

    primary = _select_primary_plate(enriched)
    return {
        "count": len(enriched),
        "detector": "yolo_easyocr" if model is not None else "opencv_easyocr",
        "primary_plate": primary,
        "plates": enriched,
    }
