# Phase 3 Plate Recognition

This folder contains the Phase 3 license plate recognition code as an isolated package inside the main Smart Parking repository.

## What Is Included

- `detect.py`: YOLO-based plate detection plus EasyOCR-based plate reading.
- `train.py`: Roboflow dataset download and YOLO training script.
- `requirements.txt`: Python dependencies.
- `Dockerfile` and `docker-compose.yml`: containerized runtime.
- `.gitignore` and `.dockerignore`: keep local data, outputs, model weights, and secrets out of git.

## What Is Intentionally Not Included

The following local/generated artifacts are not committed:

- `dataset/`
- `runs/`
- `.venv/`
- `.idea/`
- trained/base model files such as `*.pt`
- any `.env` file or API key

Put model weights under `models/` locally when running inference.

Expected model path:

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
