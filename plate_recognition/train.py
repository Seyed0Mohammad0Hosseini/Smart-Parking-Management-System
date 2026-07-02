import os
import shutil
import sys
import zipfile
from pathlib import Path

EPOCHS = 50
IMG_SIZE = 640
BATCH = 8
MODEL_BASE = os.environ.get("YOLO_BASE_MODEL", "yolov8n.pt")
OUTPUT_NAME = "models/plate_model.pt"

RF_WORKSPACE = "ml-datasets"
RF_PROJECT = "iranian-license-plates"
RF_VERSION = 4

API_KEY_GUIDE = "Set ROBOFLOW_API_KEY before running training."
API_KEY = os.environ.get("ROBOFLOW_API_KEY")


def check_api_key():
    if not API_KEY:
        print(API_KEY_GUIDE)
        sys.exit(1)


def download_dataset() -> str:
    dataset_dir = Path("dataset")

    if dataset_dir.exists():
        yamls = list(dataset_dir.rglob("data.yaml"))
        if yamls:
            print("[ok] Dataset already exists.")
            return str(yamls[0])

    zip_path = Path("dataset.zip")
    if zip_path.exists():
        print("[*] dataset.zip found; extracting ...")
        with zipfile.ZipFile(zip_path, "r") as z:
            z.extractall("dataset")
        yamls = list(dataset_dir.rglob("data.yaml"))
        if yamls:
            return str(yamls[0])

    try:
        from roboflow import Roboflow
    except ImportError:
        os.system(f"{sys.executable} -m pip install roboflow -q")
        from roboflow import Roboflow

    print("[*] Downloading dataset from Roboflow ...")
    rf = Roboflow(api_key=API_KEY)
    project = rf.workspace(RF_WORKSPACE).project(RF_PROJECT)
    version = project.version(RF_VERSION)
    version.download("yolov8", location="dataset", overwrite=False)

    yamls = list(Path("dataset").rglob("data.yaml"))
    if not yamls:
        print("[!] data.yaml was not found.")
        sys.exit(1)

    print("[ok] Dataset downloaded.")
    return str(yamls[0])


def fix_yaml_paths(yaml_path: str):
    import yaml

    yaml_file = Path(yaml_path).resolve()
    yaml_dir = yaml_file.parent

    with open(yaml_file, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f)

    print(f"[*] data.yaml before fix: {data}")

    for key in ["train", "val", "test"]:
        if key not in data or not data[key]:
            continue

        raw = str(data[key])
        p = Path(raw)

        if p.is_absolute() and p.exists():
            continue

        c1 = (yaml_dir / raw).resolve()
        if c1.exists():
            data[key] = str(c1)
            continue

        c2 = (yaml_dir.parent / raw.lstrip("./\\")).resolve()
        if c2.exists():
            data[key] = str(c2)
            continue

        c3 = (yaml_dir / raw / "images").resolve()
        if c3.exists():
            data[key] = str(c3)
            continue

        c4 = (Path.cwd() / raw).resolve()
        if c4.exists():
            data[key] = str(c4)
            continue

        print(f"[!] Path for {key} was not found: {raw}")

    print(f"[ok] data.yaml after fix: {data}")

    with open(yaml_file, "w", encoding="utf-8") as f:
        yaml.dump(data, f, allow_unicode=True)


def train(yaml_path: str):
    from ultralytics import YOLO

    fix_yaml_paths(yaml_path)

    yaml_abs = str(Path(yaml_path).resolve())

    print(f"\n[*] Starting training: {EPOCHS} epochs | imgsz={IMG_SIZE} | batch={BATCH}")
    model = YOLO(MODEL_BASE)

    model.train(
        data=yaml_abs,
        epochs=EPOCHS,
        imgsz=IMG_SIZE,
        batch=BATCH,
        name="plate_run",
        exist_ok=True,
        patience=15,
        augment=True,
        hsv_h=0.015,
        hsv_s=0.5,
        hsv_v=0.3,
        fliplr=0.0,
    )

    best = Path("runs/detect/plate_run/weights/best.pt")
    if best.exists():
        output_path = Path(OUTPUT_NAME)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(best, output_path)
        print(f"\n[ok] Model saved: {output_path}")
    else:
        print("[!] best.pt was not found.")


if __name__ == "__main__":
    check_api_key()
    yaml_path = download_dataset()
    train(yaml_path)
