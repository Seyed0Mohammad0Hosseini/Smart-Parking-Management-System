import argparse
import json
import re
import sys
import unicodedata
from datetime import datetime
from pathlib import Path

import cv2
import numpy as np
from ultralytics import YOLO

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


def init_ocr():
    try:
        import easyocr
        return easyocr.Reader(["fa", "en"], gpu=False, verbose=False)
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


def run_ocr(reader, image: np.ndarray) -> list[dict]:
    if reader is None or image is None or image.size == 0:
        return []
    try:
        results = reader.readtext(
            image,
            detail=1,
            paragraph=False,
            decoder="beamsearch",
            min_size=5,
            text_threshold=0.3,
            low_text=0.2,
            allowlist=PLATE_ALLOWLIST,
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
        normalized.append({
            "text": text,
            "confidence": round(float(confidence), 4),
            "x": min(xs),
        })
    normalized.sort(key=lambda item: item["x"])
    return normalized


def score_candidate(text: str, confidence: float) -> float:
    digits = digits_only(text)
    letters = letters_only(text)
    score = confidence
    score += min(len(digits), 7) * 0.12
    score += 0.45 if letters else 0.0
    score += 0.3 if "ایران" in clean_plate_text(text) else 0.0
    if len(digits) < 4:
        score -= 0.4
    return score


def read_plate(reader, plate_crop: np.ndarray) -> dict:
    candidates = []
    raw_ocr = {}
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

    if not candidates:
        return {
            "text": "",
            "normalized_text": "",
            "status": "needs_review",
            "is_valid": False,
            "ocr_confidence": 0.0,
            "raw_ocr": raw_ocr,
        }

    best = max(candidates, key=lambda item: item["score"])
    digits = digits_only(best["text"])
    letters = letters_only(best["text"])
    normalized = f"{digits[:2]}{letters[:1]}{digits[2:5]}-{digits[-2:]}" if len(digits) >= 5 else digits
    is_valid = len(digits) >= 6 and bool(letters)
    return {
        "text": best["text"],
        "normalized_text": normalized,
        "status": "valid" if is_valid else "needs_review",
        "is_valid": is_valid,
        "ocr_confidence": best["confidence"],
        "ocr_variant": best["variant"],
        "raw_ocr": raw_ocr,
    }


def load_models(model_path: str):
    model = YOLO(str(model_path))
    reader = init_ocr()
    return model, reader


def detect_plate(image_path: str, model, reader, conf_thresh: float = 0.35) -> list[dict]:
    img_path = Path(image_path)
    if not img_path.exists():
        raise FileNotFoundError(f"Image was not found: {image_path}")
    img = cv2.imread(str(img_path))
    if img is None:
        raise ValueError(f"Could not open image: {image_path}")

    results = model(img, conf=conf_thresh, verbose=False)[0]
    plates = []
    for box in results.boxes:
        x1, y1, x2, y2 = map(int, box.xyxy[0])
        conf = float(box.conf[0])
        pad = 8
        x1p = max(0, x1 - pad)
        y1p = max(0, y1 - pad)
        x2p = min(img.shape[1], x2 + pad)
        y2p = min(img.shape[0], y2 + pad)
        crop = img[y1p:y2p, x1p:x2p]
        ocr_result = read_plate(reader, crop)
        plates.append({
            **ocr_result,
            "confidence": round(conf, 4),
            "detection_confidence": round(conf, 4),
            "box": [x1, y1, x2, y2],
            "crop_box": [x1p, y1p, x2p, y2p],
        })
    return plates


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
    model_path = Path(args.model)
    if not model_path.exists():
        print(f"[!] Model was not found: {model_path}")
        sys.exit(1)

    print("[*] Loading model and OCR reader ...")
    model, reader = load_models(str(model_path))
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
