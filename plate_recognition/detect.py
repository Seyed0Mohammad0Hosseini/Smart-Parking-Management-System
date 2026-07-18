import argparse
import json
import os
import re
import sys
import unicodedata
from datetime import datetime
from pathlib import Path

import cv2
import numpy as np

PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩"
ASCII_DIGITS = "0123456789"
PERSIAN_LETTERS = set("اآبپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی")
DIGIT_TRANSLATION = {
    ord(ch): str(i)
    for digits in (PERSIAN_DIGITS, ARABIC_DIGITS)
    for i, ch in enumerate(digits)
}
CHAR_TRANSLATION = {
    ord("ك"): "ک",
    ord("ي"): "ی",
    ord("ى"): "ی",
    ord("ة"): "ه",
    ord("ۀ"): "ه",
    ord("ؤ"): "و",
    ord("أ"): "ا",
    ord("إ"): "ا",
    ord("ٱ"): "ا",
    ord("ئ"): "ی",
}
DIGIT_CONFUSIONS = str.maketrans({
    "O": "0",
    "o": "0",
    "Q": "0",
    "I": "1",
    "l": "1",
    "|": "1",
    "!": "1",
    "Z": "2",
    "S": "5",
    "s": "5",
    "B": "8",
    "G": "6",
    "q": "9",
})
PLATE_ALLOWLIST = ASCII_DIGITS + PERSIAN_DIGITS + ARABIC_DIGITS + "".join(sorted(PERSIAN_LETTERS)) + "كيىIRANiranایران "


def normalize_text(text: str) -> str:
    text = unicodedata.normalize("NFKC", str(text or ""))
    text = text.translate(CHAR_TRANSLATION)
    text = text.translate(DIGIT_TRANSLATION)
    return text.replace("\u200c", "").replace("\u200e", "").replace("\u200f", "")


def clean_plate_text(text: str) -> str:
    text = normalize_text(text).translate(DIGIT_CONFUSIONS)
    text = re.sub(r"(?i)iran", " ایران ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def digits_only(text: str) -> str:
    return "".join(ch for ch in clean_plate_text(text) if ch.isdigit())


def letters_only(text: str) -> str:
    return "".join(ch for ch in clean_plate_text(text) if ch in PERSIAN_LETTERS)


def plate_letters_only(text: str) -> str:
    return letters_only(clean_plate_text(text).replace("ایران", ""))


def _normalized_whole_crop_candidate(text: str) -> str:
    digits = digits_only(text)
    letters = plate_letters_only(text)
    if len(digits) == 7 and letters:
        return f"{digits[:2]}{letters[0]}{digits[2:5]}-{digits[5:7]}"
    return ""


def init_ocr():
    try:
        import easyocr
        model_directory = os.getenv("EASYOCR_MODEL_DIR")
        if model_directory:
            Path(model_directory).mkdir(parents=True, exist_ok=True)
        return easyocr.Reader(
            ["fa", "en"],
            gpu=False,
            verbose=False,
            model_storage_directory=model_directory,
        )
    except ImportError:
        print("[!] easyocr is not installed.")
        return None


def resize_for_ocr(crop: np.ndarray, min_height: int = 160, min_width: int = 420) -> np.ndarray:
    if crop is None or crop.size == 0:
        return crop
    h, w = crop.shape[:2]
    if h <= 0 or w <= 0:
        return crop
    scale = max(min_height / h, min_width / w, 1.0)
    scale = min(scale, 5.0)
    if scale <= 1.05:
        return crop
    return cv2.resize(crop, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_CUBIC)


def resize_down(crop: np.ndarray, max_dimension: int = 640) -> np.ndarray:
    if crop is None or crop.size == 0:
        return crop
    height, width = crop.shape[:2]
    scale = min(1.0, max_dimension / max(height, width, 1))
    if scale >= 1.0:
        return crop
    return cv2.resize(
        crop,
        (max(int(width * scale), 1), max(int(height * scale), 1)),
        interpolation=cv2.INTER_AREA,
    )


def preprocess_variants(crop: np.ndarray) -> list[tuple[str, np.ndarray]]:
    base = resize_for_ocr(crop)
    if base is None or base.size == 0:
        return []
    gray = cv2.cvtColor(base, cv2.COLOR_BGR2GRAY)
    gray = cv2.bilateralFilter(gray, 5, 50, 50)
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(4, 4))
    enhanced = clahe.apply(gray)
    _, binary = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    kernel = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]])
    sharp = cv2.filter2D(base, -1, kernel)
    return [
        ("raw", base),
        ("sharp", sharp),
        ("binary", cv2.cvtColor(binary, cv2.COLOR_GRAY2BGR)),
        ("binary_inv", cv2.cvtColor(cv2.bitwise_not(binary), cv2.COLOR_GRAY2BGR)),
    ]


def run_ocr(
    reader,
    image: np.ndarray,
    allowlist: str = PLATE_ALLOWLIST,
    decoder: str = "beamsearch",
) -> list[dict]:
    if reader is None or image is None or image.size == 0:
        return []
    try:
        results = reader.readtext(
            image,
            detail=1,
            paragraph=False,
            decoder=decoder,
            min_size=5,
            text_threshold=0.3,
            low_text=0.2,
            allowlist=allowlist,
        )
    except Exception:
        return []

    normalized = []
    for result in results:
        if len(result) != 3:
            continue
        bbox, text, confidence = result
        text = clean_plate_text(text)
        if not text:
            continue
        xs = [float(point[0]) for point in bbox] if bbox is not None else [0.0]
        ys = [float(point[1]) for point in bbox] if bbox is not None else [0.0]
        normalized.append({
            "text": text,
            "confidence": round(float(confidence), 4),
            "x": min(xs),
            "box": [
                int(max(min(xs), 0)),
                int(max(min(ys), 0)),
                int(max(xs)),
                int(max(ys)),
            ],
        })
    normalized.sort(key=lambda item: item["x"])
    return normalized


def direct_recognize(
    reader,
    image: np.ndarray,
    allowlist: str,
    decoder: str = "beamsearch",
) -> tuple[str, float]:
    if reader is None or image is None or image.size == 0:
        return "", 0.0
    gray = image if image.ndim == 2 else cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    height, width = gray.shape[:2]
    if height <= 0 or width <= 0:
        return "", 0.0
    try:
        results = reader.recognize(
            gray,
            horizontal_list=[[0, width, 0, height]],
            free_list=[],
            decoder=decoder,
            allowlist=allowlist,
            detail=1,
            paragraph=False,
        )
    except Exception:
        return "", 0.0
    if not results:
        return "", 0.0
    best = max(results, key=lambda item: float(item[2]) if len(item) >= 3 else 0.0)
    if len(best) < 3:
        return "", 0.0
    return clean_plate_text(best[1]), float(best[2])


def score_candidate(text: str, confidence: float) -> float:
    digits = digits_only(text)
    letters = plate_letters_only(text)
    score = confidence
    score += min(len(digits), 7) * 0.12
    score += 0.45 if letters else 0.0
    score += 0.3 if "ایران" in clean_plate_text(text) else 0.0
    if len(digits) < 4:
        score -= 0.4
    return score


def _order_quad(points: np.ndarray) -> np.ndarray:
    points = np.asarray(points, dtype="float32")
    ordered = np.zeros((4, 2), dtype="float32")
    sums = points.sum(axis=1)
    differences = np.diff(points, axis=1).reshape(-1)
    ordered[0] = points[np.argmin(sums)]
    ordered[2] = points[np.argmax(sums)]
    ordered[1] = points[np.argmin(differences)]
    ordered[3] = points[np.argmax(differences)]
    return ordered


def _warp_quad(image: np.ndarray, points: np.ndarray) -> np.ndarray:
    top_left, top_right, bottom_right, bottom_left = _order_quad(points)
    width = int(max(
        np.linalg.norm(bottom_right - bottom_left),
        np.linalg.norm(top_right - top_left),
    ))
    height = int(max(
        np.linalg.norm(top_right - bottom_right),
        np.linalg.norm(top_left - bottom_left),
    ))
    if width < 20 or height < 8:
        return image
    destination = np.array(
        [[0, 0], [width - 1, 0], [width - 1, height - 1], [0, height - 1]],
        dtype="float32",
    )
    matrix = cv2.getPerspectiveTransform(_order_quad(points), destination)
    warped = cv2.warpPerspective(image, matrix, (width, height))
    if warped.shape[0] > warped.shape[1]:
        warped = cv2.rotate(warped, cv2.ROTATE_90_CLOCKWISE)
    return warped


def rectify_plate_crop(crop: np.ndarray) -> np.ndarray:
    """Straighten the brightest plate-like rectangle inside a localized crop."""
    if crop is None or crop.size == 0:
        return crop
    gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blurred, 45, 160)
    edges = cv2.morphologyEx(
        edges,
        cv2.MORPH_CLOSE,
        cv2.getStructuringElement(cv2.MORPH_RECT, (9, 3)),
        iterations=2,
    )
    contours, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    crop_area = max(crop.shape[0] * crop.shape[1], 1)
    best = None
    best_score = float("-inf")

    for contour in sorted(contours, key=cv2.contourArea, reverse=True)[:60]:
        rectangle = cv2.minAreaRect(contour)
        width, height = rectangle[1]
        if width <= 0 or height <= 0:
            continue
        long_side, short_side = max(width, height), min(width, height)
        ratio = long_side / short_side
        area_ratio = (long_side * short_side) / crop_area
        if not 3.0 <= ratio <= 7.2 or not 0.08 <= area_ratio <= 0.92:
            continue
        candidate = _warp_quad(crop, cv2.boxPoints(rectangle))
        if candidate is None or candidate.size == 0:
            continue
        brightness = float(cv2.cvtColor(candidate, cv2.COLOR_BGR2GRAY).mean()) / 255.0
        score = area_ratio + 0.45 * brightness - 0.08 * abs(ratio - 4.7)
        if score > best_score:
            best_score = score
            best = candidate

    return best if best is not None else crop


def _segment_variants(segment: np.ndarray) -> list[tuple[str, np.ndarray]]:
    if segment is None or segment.size == 0:
        return []
    height, width = segment.shape[:2]
    scale = max(128 / max(height, 1), 2.0)
    scale = min(scale, 6.0)
    resized = cv2.resize(
        segment,
        (max(int(width * scale), 8), max(int(height * scale), 8)),
        interpolation=cv2.INTER_CUBIC,
    )
    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    gray = cv2.copyMakeBorder(gray, 18, 18, 18, 18, cv2.BORDER_CONSTANT, value=255)
    enhanced = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(4, 4)).apply(gray)
    _, binary = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    return [
        ("gray", gray),
        ("enhanced", enhanced),
        ("binary", binary),
    ]


def _recognize_fixed_segment(
    reader,
    segment: np.ndarray,
    *,
    kind: str,
    expected_length: int,
) -> dict:
    allowlist = (
        ASCII_DIGITS + PERSIAN_DIGITS + ARABIC_DIGITS
        if kind == "digits"
        else "".join(sorted(PERSIAN_LETTERS)) + "كيى" + ASCII_DIGITS + PERSIAN_DIGITS + ARABIC_DIGITS
    )
    attempts = []
    votes: dict[str, list[tuple[float, float]]] = {}
    variant_weights = {
        "gray": 1.30,
        "enhanced": 1.20,
        "binary": 1.00,
        "binary_inv": 0.65,
    }

    for variant_name, variant in _segment_variants(segment):
        text, confidence = direct_recognize(reader, variant, allowlist)
        if kind == "digits":
            value = digits_only(text)
        else:
            value = plate_letters_only(text)
            if not value and digits_only(text) == "5":
                value = "ه"
        if len(value) > expected_length:
            value = value[-expected_length:] if kind == "digits" else value[:expected_length]
        attempts.append({
            "variant": variant_name,
            "text": text,
            "value": value,
            "confidence": round(confidence, 4),
        })
        if len(value) == expected_length:
            votes.setdefault(value, []).append((confidence, variant_weights[variant_name]))

    if not votes:
        return {
            "value": "",
            "confidence": 0.0,
            "support": 0,
            "reliable": False,
            "attempts": attempts,
        }

    value, observations = max(
        votes.items(),
        key=lambda item: (
            len(item[1]),
            sum(weight for _, weight in item[1]),
            sum(confidence * weight for confidence, weight in item[1])
            / sum(weight for _, weight in item[1]),
        ),
    )
    confidences = [confidence for confidence, _ in observations]
    average = sum(confidences) / len(confidences)
    consensus_threshold = 0.12 if kind == "letters" else 0.30
    reliable = (
        len(confidences) >= 2 and average >= consensus_threshold
    ) or max(confidences) >= 0.82
    return {
        "value": value,
        "confidence": round(average, 4),
        "support": len(confidences),
        "reliable": reliable,
        "attempts": attempts,
    }


def read_structured_plate(reader, plate_crop: np.ndarray) -> dict:
    rectified = rectify_plate_crop(plate_crop)
    if rectified is None or rectified.size == 0:
        return {"is_valid": False, "segments": {}}
    normalized = cv2.resize(rectified, (640, 140), interpolation=cv2.INTER_CUBIC)
    height, width = normalized.shape[:2]

    def part(x1: float, x2: float, y1: float = 0.08, y2: float = 0.96):
        return normalized[int(height * y1):int(height * y2), int(width * x1):int(width * x2)]

    segments = {
        "two_digit": _recognize_fixed_segment(
            reader, part(0.105, 0.285), kind="digits", expected_length=2
        ),
        "letter": _recognize_fixed_segment(
            reader, part(0.275, 0.415), kind="letters", expected_length=1
        ),
        "three_digit": _recognize_fixed_segment(
            reader, part(0.395, 0.745), kind="digits", expected_length=3
        ),
        "city_code": _recognize_fixed_segment(
            reader, part(0.775, 0.985, 0.25, 0.98), kind="digits", expected_length=2
        ),
    }
    complete = all(segment["value"] for segment in segments.values())
    reliable = complete and all(segment["reliable"] for segment in segments.values())
    confidence = (
        sum(segment["confidence"] for segment in segments.values()) / len(segments)
        if complete else 0.0
    )
    two_digit = segments["two_digit"]["value"]
    letter = segments["letter"]["value"]
    three_digit = segments["three_digit"]["value"]
    city_code = segments["city_code"]["value"]
    normalized_text = (
        f"{two_digit}{letter}{three_digit}-{city_code}" if complete else ""
    )
    return {
        "text": normalized_text,
        "normalized_text": normalized_text,
        "status": "valid" if reliable else "needs_review",
        "is_valid": reliable,
        "ocr_confidence": round(confidence, 4),
        "ocr_variant": "segmented_consensus",
        "recognition_method": "segmented_easyocr",
        "segments": segments,
        "rectified_shape": list(rectified.shape[:2]),
    }


def extract_layout_hint(raw_ocr: dict[str, list[dict]]) -> dict | None:
    letter_class = re.escape("".join(sorted(PERSIAN_LETTERS)) + "كيى5")
    pattern = re.compile(
        rf"^(?P<three>\d{{3}})0?(?P<city>\d{{2}})(?P<letter>[{letter_class}])(?P<two>\d{{2}})$"
    )
    variant_weights = {"raw": 1.30, "sharp": 1.15, "binary": 1.00, "binary_inv": 0.70}
    votes: dict[tuple[str, str, str, str], list[tuple[float, float, str]]] = {}

    for variant_name, entries in raw_ocr.items():
        for entry in entries:
            compact = clean_plate_text(entry.get("text", "")).replace("ایران", "")
            compact = re.sub(r"[A-Za-z\s\-_]", "", compact)
            match = pattern.fullmatch(compact)
            if not match:
                continue
            letter = match.group("letter")
            if letter == "5":
                letter = "ه"
            fields = (
                match.group("two"),
                letter,
                match.group("three"),
                match.group("city"),
            )
            votes.setdefault(fields, []).append((
                float(entry.get("confidence", 0.0)),
                variant_weights.get(variant_name, 0.8),
                variant_name,
            ))

    if not votes:
        return None
    fields, observations = max(
        votes.items(),
        key=lambda item: (
            len(item[1]),
            sum(weight for _, weight, _ in item[1]),
            sum(confidence * weight for confidence, weight, _ in item[1])
            / sum(weight for _, weight, _ in item[1]),
        ),
    )
    two_digit, letter, three_digit, city_code = fields
    confidences = [confidence for confidence, _, _ in observations]
    return {
        "two_digit": two_digit,
        "letter": letter,
        "three_digit": three_digit,
        "city_code": city_code,
        "confidence": round(sum(confidences) / len(confidences), 4),
        "support": len(observations),
        "variants": [variant for _, _, variant in observations],
    }


def _segment_support_confidence(segment: dict, expected: str) -> float:
    confidences = [
        float(attempt.get("confidence", 0.0))
        for attempt in segment.get("attempts", [])
        if attempt.get("value") == expected
    ]
    if segment.get("value") == expected:
        confidences.append(float(segment.get("confidence", 0.0)))
    return max(confidences, default=0.0)


def _layout_consensus_result(
    structured: dict | None,
    layout_hint: dict | None,
    raw_ocr: dict[str, list[dict]],
    *,
    min_layout_confidence: float = 0.40,
) -> dict | None:
    if not structured or not layout_hint:
        return None

    segments = structured.get("segments", {})
    fields = {
        "two_digit": layout_hint["two_digit"],
        "letter": layout_hint["letter"],
        "three_digit": layout_hint["three_digit"],
        "city_code": layout_hint["city_code"],
    }
    minimum_support = {
        "two_digit": 0.30,
        "letter": 0.12,
        "three_digit": 0.30,
        "city_code": 0.30,
    }
    support_confidences = {
        name: _segment_support_confidence(segments.get(name, {}), value)
        for name, value in fields.items()
    }
    supported = all(
        support_confidences[name] >= minimum_support[name]
        for name in fields
    )
    if not supported or layout_hint["confidence"] < min_layout_confidence:
        return None

    normalized_text = (
        f"{fields['two_digit']}{fields['letter']}"
        f"{fields['three_digit']}-{fields['city_code']}"
    )
    segment_confidence = sum(support_confidences.values()) / len(support_confidences)
    confidence = (layout_hint["confidence"] + segment_confidence) / 2
    consensus_segments = {
        name: {
            **segments[name],
            "value": value,
            "confidence": round(support_confidences[name], 4),
            "source": "layout_and_segment_consensus",
        }
        for name, value in fields.items()
    }
    return {
        **structured,
        "text": normalized_text,
        "normalized_text": normalized_text,
        "status": "valid",
        "is_valid": True,
        "ocr_confidence": round(confidence, 4),
        "ocr_variant": "layout_and_segment_consensus",
        "recognition_method": "layout_consensus_easyocr",
        "segments": consensus_segments,
        "consensus_fields": fields,
        "raw_ocr": {
            **raw_ocr,
            "segmented": segments,
            "layout_hint": layout_hint,
            "support_confidences": support_confidences,
        },
    }


def read_plate(reader, plate_crop: np.ndarray, try_structured: bool = False) -> dict:
    structured = read_structured_plate(reader, plate_crop) if try_structured else None
    candidates = []
    raw_ocr = {}
    layout_hint = None
    for variant_name, variant in preprocess_variants(plate_crop):
        entries = run_ocr(reader, variant)
        raw_ocr[variant_name] = entries
        if not entries:
            continue
        joined = " ".join(entry["text"] for entry in entries)
        confidence = sum(entry["confidence"] for entry in entries) / max(1, len(entries))
        candidates.append({
            "text": clean_plate_text(joined),
            "confidence": round(confidence, 4),
            "variant": variant_name,
            "score": score_candidate(joined, confidence),
        })

        # The raw crop is often enough. Stop once the whole-layout reading and
        # all four independently read plate segments agree, avoiding three
        # additional full-crop OCR passes in the common case.
        layout_hint = extract_layout_hint(raw_ocr)
        consensus = _layout_consensus_result(
            structured,
            layout_hint,
            raw_ocr,
            min_layout_confidence=0.75,
        )
        if consensus:
            return consensus

    layout_hint = extract_layout_hint(raw_ocr)
    consensus = _layout_consensus_result(structured, layout_hint, raw_ocr)
    if consensus:
        return consensus

    if structured and structured.get("is_valid"):
        return {
            **structured,
            "raw_ocr": {
                **raw_ocr,
                "segmented": structured["segments"],
                **({"layout_hint": layout_hint} if layout_hint else {}),
            },
        }

    if not candidates:
        return {
            "text": "",
            "normalized_text": "",
            "status": "needs_review",
            "is_valid": False,
            "ocr_confidence": 0.0,
            "raw_ocr": {
                **raw_ocr,
                **({"segmented": structured["segments"]} if structured else {}),
                **({"layout_hint": layout_hint} if layout_hint else {}),
            },
        }

    best = max(candidates, key=lambda item: item["score"])
    normalized = _normalized_whole_crop_candidate(best["text"])
    return {
        "text": best["text"],
        "normalized_text": normalized,
        "status": "needs_review",
        "is_valid": False,
        "ocr_confidence": best["confidence"],
        "ocr_variant": best["variant"],
        "recognition_method": "whole_crop_easyocr",
        "segments": structured["segments"] if structured else {},
        "raw_ocr": {
            **raw_ocr,
            **({"segmented": structured["segments"]} if structured else {}),
            **({"layout_hint": layout_hint} if layout_hint else {}),
        },
    }


def load_models(model_path: str | None = None):
    model = None
    if model_path and Path(model_path).exists():
        # Keep the heavyweight inference dependency lazy so parsing/unit tests
        # can run without downloading PyTorch and the full YOLO toolchain.
        from ultralytics import YOLO

        model = YOLO(str(model_path))
    reader = init_ocr()
    return model, reader


def _looks_like_plate_anchor(entry: dict) -> bool:
    text = entry.get("text", "")
    digit_count = len(digits_only(text))
    if not 6 <= digit_count <= 9:
        return False
    x1, y1, x2, y2 = entry.get("box", [0, 0, 0, 0])
    if (x2 - x1) <= 2 * max(y2 - y1, 1):
        return False
    has_plate_letter = bool(plate_letters_only(text))
    has_layout = extract_layout_hint({"raw": [entry]}) is not None
    return has_plate_letter or has_layout


def locate_plate_regions_with_ocr(
    reader,
    img: np.ndarray,
) -> tuple[list[tuple[list[int], np.ndarray, str, float]], int]:
    height, width = img.shape[:2]
    max_dimension = max(height, width)
    localization_scale = (
        1.0
        if max_dimension <= 1280
        else 640 / max(max_dimension, 1)
    )
    if localization_scale < 1.0:
        scan_image = cv2.resize(
            img,
            (
                max(int(width * localization_scale), 1),
                max(int(height * localization_scale), 1),
            ),
            interpolation=cv2.INTER_AREA,
        )
        entries = run_ocr(reader, scan_image, decoder="greedy")
        inverse_scale = 1.0 / localization_scale
        for entry in entries:
            entry["x"] = float(entry["x"]) * inverse_scale
            entry["box"] = [
                int(round(coordinate * inverse_scale))
                for coordinate in entry["box"]
            ]
    else:
        entries = run_ocr(reader, img)
    anchors = [entry for entry in entries if _looks_like_plate_anchor(entry)]
    regions = []
    for anchor in sorted(anchors, key=lambda item: item["confidence"], reverse=True)[:3]:
        ax1, ay1, ax2, ay2 = anchor["box"]
        anchor_height = max(ay2 - ay1, 1)
        anchor_center_y = (ay1 + ay2) / 2
        row_entries = []
        for entry in entries:
            x1, y1, x2, y2 = entry["box"]
            center_y = (y1 + y2) / 2
            horizontal_distance = max(x1 - ax2, ax1 - x2, 0)
            is_marker = (
                "ایران" in entry["text"]
                or "iran" in entry["text"].lower()
                or "ran" in entry["text"].lower()
            )
            is_nearby_plate_text = (
                bool(digits_only(entry["text"]))
                and horizontal_distance <= 0.65 * anchor_height
            )
            if (is_marker or is_nearby_plate_text) and abs(center_y - anchor_center_y) <= 1.2 * anchor_height:
                row_entries.append(entry)
        if not row_entries:
            row_entries = [anchor]

        x1 = min(entry["box"][0] for entry in row_entries)
        y1 = min(entry["box"][1] for entry in row_entries)
        x2 = max(entry["box"][2] for entry in row_entries)
        y2 = max(entry["box"][3] for entry in row_entries)
        row_width = max(x2 - x1, 1)
        row_height = max(y2 - y1, 1)
        x_padding = max(int(row_width * 0.10), int(row_height * 0.45), 8)
        y_padding = max(int(row_height * 0.25), 8)
        x1 = max(0, x1 - x_padding)
        y1 = max(0, y1 - y_padding)
        x2 = min(img.shape[1], x2 + x_padding)
        y2 = min(img.shape[0], y2 + y_padding)
        ratio = (x2 - x1) / max(y2 - y1, 1)
        if not 2.0 <= ratio <= 8.5:
            anchor_width = max(ax2 - ax1, 1)
            x_padding = max(int(anchor_width * 0.12), 8)
            y_padding = max(int(anchor_height * 0.22), 8)
            x1 = max(0, ax1 - x_padding)
            y1 = max(0, ay1 - y_padding)
            x2 = min(img.shape[1], ax2 + x_padding)
            y2 = min(img.shape[0], ay2 + y_padding)
            ratio = (x2 - x1) / max(y2 - y1, 1)
        if 2.0 <= ratio <= 8.5:
            regions.append((
                [x1, y1, x2, y2],
                img[y1:y2, x1:x2],
                "ocr_text_localization",
                round(float(anchor["confidence"]), 4),
            ))
    return regions, len(entries)


def detect_plate_regions(img: np.ndarray, reader=None) -> list[tuple[list[int], np.ndarray, str, float]]:
    """Find plate-shaped regions when dedicated YOLO weights are unavailable."""
    use_full_image_ocr = max(img.shape[:2]) <= 1280
    ocr_regions, ocr_entry_count = (
        locate_plate_regions_with_ocr(reader, img)
        if reader is not None and use_full_image_ocr
        else ([], 0)
    )
    if ocr_regions:
        return ocr_regions

    # A document or UI screenshot can contain text and rectangular contours
    # without containing a plate. If OCR found text but none of it looked like
    # a plate anchor, contour guessing is unsafe and unnecessarily expensive.
    if ocr_entry_count > 0:
        return []

    height, width = img.shape[:2]
    image_area = max(height * width, 1)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    gray = cv2.bilateralFilter(gray, 11, 17, 17)
    edges = cv2.Canny(gray, 30, 200)
    contours, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    regions = []
    for contour in sorted(contours, key=cv2.contourArea, reverse=True)[:80]:
        x, y, w, h = cv2.boundingRect(contour)
        if h <= 0:
            continue
        ratio = w / h
        area_ratio = (w * h) / image_area
        if 2.0 <= ratio <= 7.0 and 0.002 <= area_ratio <= 0.35:
            pad_x = max(int(w * 0.05), 4)
            pad_y = max(int(h * 0.15), 4)
            x1, y1 = max(0, x - pad_x), max(0, y - pad_y)
            x2, y2 = min(width, x + w + pad_x), min(height, y + h + pad_y)
            regions.append((
                [x1, y1, x2, y2],
                img[y1:y2, x1:x2],
                "opencv_contour",
                round(min(area_ratio * 4, 0.55), 4),
            ))
        if len(regions) >= 4:
            break

    # EasyOCR can still find the text when contour detection misses the plate.
    if not regions:
        if not use_full_image_ocr:
            return []
        regions.append(([0, 0, width, height], img, "full_image", 0.05))
    return regions


def _crop_has_plate_text(reader, crop: np.ndarray) -> bool:
    scan_crop = resize_for_ocr(resize_down(crop, max_dimension=640))
    text, confidence = direct_recognize(
        reader,
        scan_crop,
        PLATE_ALLOWLIST,
        decoder="greedy",
    )
    if confidence < 0.10:
        return False
    height, width = scan_crop.shape[:2]
    return _looks_like_plate_anchor({
        "text": text,
        "confidence": confidence,
        "x": 0.0,
        "box": [0, 0, width, height],
    })


def _complete_plate_key(result: dict) -> str | None:
    normalized = str(result.get("normalized_text") or "")
    if re.fullmatch(r"\d{2}[^\W\d_]\d{3}-\d{2}", normalized):
        return normalized
    return None


def _expanded_detection_crop(
    image: np.ndarray,
    box: tuple[int, int, int, int],
    x_padding_ratio: float | None,
    y_padding_ratio: float | None,
) -> tuple[list[int], np.ndarray]:
    x1, y1, x2, y2 = box
    width = max(x2 - x1, 1)
    height = max(y2 - y1, 1)
    if x_padding_ratio is None or y_padding_ratio is None:
        pad_x = pad_y = 8
    else:
        pad_x = max(int(width * x_padding_ratio), 8)
        pad_y = max(int(height * y_padding_ratio), 8)
    crop_box = [
        max(0, x1 - pad_x),
        max(0, y1 - pad_y),
        min(image.shape[1], x2 + pad_x),
        min(image.shape[0], y2 + pad_y),
    ]
    xa, ya, xb, yb = crop_box
    return crop_box, image[ya:yb, xa:xb]


def read_detection_with_consensus(
    reader,
    image: np.ndarray,
    box: tuple[int, int, int, int],
) -> tuple[dict, list[int]]:
    padding_variants = [
        ("tight", None, None),
        ("medium", 0.10, 0.30),
        ("wide", 0.15, 0.50),
        ("extra_wide", 0.20, 0.70),
    ]
    candidates: list[tuple[dict, list[int], str]] = []
    seen_boxes = set()
    valid_votes: dict[str, int] = {}

    for variant_name, x_ratio, y_ratio in padding_variants:
        crop_box, crop = _expanded_detection_crop(image, box, x_ratio, y_ratio)
        crop_key = tuple(crop_box)
        if crop_key in seen_boxes:
            continue
        seen_boxes.add(crop_key)
        result = read_plate(reader, crop, try_structured=True)
        candidates.append((result, crop_box, variant_name))

        plate_key = _complete_plate_key(result) if result.get("is_valid") else None
        if plate_key:
            valid_votes[plate_key] = valid_votes.get(plate_key, 0) + 1
            if valid_votes[plate_key] >= 2:
                break

    if not candidates:
        return {
            "text": "",
            "normalized_text": "",
            "status": "needs_review",
            "is_valid": False,
            "ocr_confidence": 0.0,
        }, list(box)

    winning_key = max(
        valid_votes,
        key=lambda key: (valid_votes[key], key),
        default=None,
    )
    has_consensus = bool(winning_key and valid_votes[winning_key] >= 2)
    if has_consensus:
        eligible = [
            candidate for candidate in candidates
            if _complete_plate_key(candidate[0]) == winning_key
        ]
    else:
        eligible = candidates

    selected_result, selected_box, selected_variant = max(
        eligible,
        key=lambda candidate: (
            bool(candidate[0].get("is_valid")),
            float(candidate[0].get("ocr_confidence") or 0.0),
        ),
    )
    selected_result = dict(selected_result)
    if selected_result.get("is_valid") and not has_consensus:
        selected_result.update({
            "status": "needs_review",
            "is_valid": False,
            "validation_reason": "single_crop_without_consensus",
        })
    elif has_consensus:
        selected_result["validation_reason"] = "multi_crop_consensus"

    selected_result["crop_variant"] = selected_variant
    selected_result["crop_consensus_support"] = (
        valid_votes.get(winning_key, 0) if winning_key else 0
    )
    selected_result["recognition_attempts"] = [
        {
            "crop_variant": variant_name,
            "crop_box": crop_box,
            "normalized_text": result.get("normalized_text"),
            "status": result.get("status"),
            "is_valid": bool(result.get("is_valid")),
            "ocr_confidence": result.get("ocr_confidence", 0.0),
        }
        for result, crop_box, variant_name in candidates
    ]
    return selected_result, selected_box


def detect_plate_image(img: np.ndarray, model, reader, conf_thresh: float = 0.35) -> list[dict]:
    if model is None:
        plates = []
        seen = set()
        for box, crop, localization_method, localization_confidence in detect_plate_regions(img, reader):
            if (
                localization_method == "opencv_contour"
                and not _crop_has_plate_text(reader, crop)
            ):
                continue
            ocr_result = read_plate(
                reader,
                crop,
                try_structured=localization_method != "full_image",
            )
            candidate_key = ocr_result.get("normalized_text") or ocr_result.get("text")
            if not candidate_key or len(digits_only(candidate_key)) < 4 or candidate_key in seen:
                continue
            seen.add(candidate_key)
            plates.append({
                **ocr_result,
                "confidence": ocr_result.get("ocr_confidence", 0.0),
                "detection_confidence": None,
                "detector": "opencv_easyocr",
                "localization_method": localization_method,
                "localization_confidence": localization_confidence,
                "box": box,
                "crop_box": box,
            })
        return sorted(
            plates,
            key=lambda item: (
                bool(item.get("is_valid")),
                item.get("localization_method") == "ocr_text_localization",
                item.get("localization_confidence", 0.0),
                item.get("ocr_confidence", 0.0),
            ),
            reverse=True,
        )

    results = model(img, conf=conf_thresh, verbose=False)[0]
    plates = []
    for box in results.boxes:
        x1, y1, x2, y2 = map(int, box.xyxy[0])
        conf = float(box.conf[0])
        ocr_result, crop_box = read_detection_with_consensus(
            reader,
            img,
            (x1, y1, x2, y2),
        )
        plates.append({
            **ocr_result,
            "confidence": round(conf, 4),
            "detection_confidence": round(conf, 4),
            "detector": "yolo_easyocr",
            "box": [x1, y1, x2, y2],
            "crop_box": crop_box,
        })
    return plates


def detect_plate(image_path: str, model, reader, conf_thresh: float = 0.35) -> list[dict]:
    img_path = Path(image_path)
    if not img_path.exists():
        raise FileNotFoundError(f"Image was not found: {image_path}")
    img = cv2.imread(str(img_path))
    if img is None:
        raise ValueError(f"Could not open image: {image_path}")
    return detect_plate_image(img, model, reader, conf_thresh)


def save_json(plates: list[dict], image_path: str, out_path: str | None = None) -> str:
    img_path = Path(image_path)
    out = Path(out_path) if out_path else img_path.parent / f"{img_path.stem}_plates.json"
    data = {
        "image": str(img_path.resolve()),
        "timestamp": datetime.now().isoformat(),
        "schema_version": 2,
        "valid_count": sum(1 for plate in plates if plate.get("is_valid")),
        "needs_review_count": sum(1 for plate in plates if not plate.get("is_valid")),
        "plates": plates,
    }
    with open(out, "w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, indent=2)
    return str(out)


def annotate_image(img: np.ndarray, plates: list[dict]) -> np.ndarray:
    annotated = img.copy()
    for plate in plates:
        x1, y1, x2, y2 = plate["box"]
        label = plate.get("text") or plate.get("status", "plate")
        cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 200, 0), 2)
        cv2.putText(annotated, label[:28], (x1, max(0, y1 - 8)), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 200, 0), 2)
    return annotated


def parse_args():
    parser = argparse.ArgumentParser(description="Detect and read Iranian license plates.")
    parser.add_argument("--image", required=True, help="Input image path")
    parser.add_argument("--model", default="models/plate_model.pt", help="YOLO plate detector weights")
    parser.add_argument("--conf", type=float, default=0.35, help="YOLO confidence threshold")
    parser.add_argument("--json", action="store_true", help="Write a JSON result next to the image")
    parser.add_argument("--no-save", action="store_true", help="Do not save annotated image/crops")
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    print("[*] Loading model and OCR reader ...")
    model_path = Path(args.model)
    if not model_path.exists():
        print(f"[!] YOLO model was not found: {model_path}; using OpenCV + EasyOCR fallback.")
    model, reader = load_models(str(model_path) if model_path.exists() else None)
    print(f"[*] Processing: {args.image}")
    plates = detect_plate(args.image, model, reader, args.conf)

    if not plates:
        print("[!] No plate was detected.")
        sys.exit(0)

    for index, plate in enumerate(plates, 1):
        print(f"Plate {index}: {plate.get('text') or '<unread>'}")
        print(f"  status: {plate.get('status')}")
        print(f"  detection confidence: {plate.get('confidence', 0):.0%}")
        print(f"  OCR confidence: {plate.get('ocr_confidence', 0):.0%}")

    if args.json:
        print(f"[ok] JSON: {save_json(plates, args.image)}")

    if not args.no_save:
        img = cv2.imread(args.image)
        annotated = annotate_image(img, plates)
        img_path = Path(args.image)
        out_path = img_path.parent / f"result_{img_path.name}"
        cv2.imwrite(str(out_path), annotated)
        for index, plate in enumerate(plates, 1):
            x1, y1, x2, y2 = plate["box"]
            cv2.imwrite(str(img_path.parent / f"plate_{index}_{img_path.stem}.jpg"), img[y1:y2, x1:x2])
        print(f"[ok] Annotated image: {out_path}")
