# Plate Recognition

This folder contains the license plate recognition code as an isolated package inside the main Smart Parking repository.

## What Is Included

- `detect.py`: YOLO-based plate detection plus EasyOCR-based plate reading.
- `train.py`: Roboflow dataset download and YOLO training script.
- `requirements.txt`: Python dependencies.
- `Dockerfile` and `docker-compose.yml`: containerized runtime.
- `.gitignore` and `.dockerignore`: keep local data, outputs, auxiliary weights, and secrets out of git.
- `models/plate_model.pt`: the trained YOLOv8n plate-localization weights used by default.

## What Is Intentionally Not Included

The following local/generated artifacts are not committed:

- `dataset/`
- `runs/`
- `.venv/`
- `.idea/`
- auxiliary or newly trained model files other than `models/plate_model.pt`
- any `.env` file or API key

The included detector is available at:

```text
models/plate_model.pt
```

## Run Locally

```bash
python -m venv .venv
. .venv/Scripts/activate
pip install -r requirements.txt
python detect.py --image input/car.jpg --model models/plate_model.pt --json
```

## Run With Docker

```bash
docker build -t smart-parking-plate-recognition .
docker run --rm \
  -v "${PWD}/models:/app/models" \
  -v "${PWD}/input:/app/input" \
  -v "${PWD}/output:/app/output" \
  smart-parking-plate-recognition \
  python detect.py --image input/car.jpg --model models/plate_model.pt --json
```

Or with Compose:

```bash
docker compose run --rm plate-recognition python detect.py --image input/car.jpg --model models/plate_model.pt --json
```

## HTTP API

The main application starts this package as an internal HTTP service. Its inference endpoint is:

```text
POST /predict  (multipart field: image)
GET  /health
```

When `models/plate_model.pt` exists, YOLO detects the plate before EasyOCR reads it. When the dedicated weights are not present, the service stays usable and falls back to OpenCV plate-region detection plus EasyOCR.

The included detector was trained on [Iranian License Plates v4](https://universe.roboflow.com/ml-datasets/iranian-license-plates/dataset/4), published under CC BY 4.0. The detector metrics cover plate localization; character-reading accuracy depends on EasyOCR and image quality.

## Train

Do not hardcode the Roboflow API key. Set it in the environment:

```bash
export ROBOFLOW_API_KEY="your_key_here"
python train.py
```

PowerShell:

```powershell
$env:ROBOFLOW_API_KEY="your_key_here"
python train.py
```

Docker:

```bash
docker compose run --rm -e ROBOFLOW_API_KEY="$ROBOFLOW_API_KEY" plate-recognition python train.py
```

Training writes the final model to:

```text
models/plate_model.pt
```
