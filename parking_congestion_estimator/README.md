# Parking Congestion Estimator

This project trains a Python model on the real UCI Parking Birmingham dataset and estimates how crowded a car park is for a requested date and hour.

Dataset source: UCI Machine Learning Repository, Parking Birmingham, dataset id 482.

## Setup

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e .
```

The trained model is generated locally and is not committed to git because it is a large build artifact. Train the model before running predictions.

## Download Data

```powershell
python -m parking_congestion download
```

## Train

```powershell
python -m parking_congestion train --download
```

The trained model is saved to `models/parking_congestion.joblib`.

## List Known Parking IDs

```powershell
python -m parking_congestion parkings
```

## Predict

```powershell
python -m parking_congestion predict --parking-id BHMBCCMKT01 --datetime "2026-07-02 09:00" --hours 8
```

For an unknown parking id, pass capacity:

```powershell
python -m parking_congestion predict --parking-id NEW_PARKING --capacity 320 --datetime "2026-07-02 09:00"
```

## Python Usage

```python
from parking_congestion import predict_congestion

result = predict_congestion(
    parking_id="BHMBCCMKT01",
    when="2026-07-02 09:00",
    hours=4
)

print(result)
```

## Run With Docker

```bash
docker build -t smart-parking-congestion .
docker run --rm smart-parking-congestion python -m parking_congestion train --download
```

To keep the trained model on the host:

```bash
docker run --rm \
  -v "${PWD}/models:/app/models" \
  smart-parking-congestion \
  python -m parking_congestion train --download
```

Then predict with the same mounted `models` directory:

```bash
docker run --rm \
  -v "${PWD}/models:/app/models" \
  smart-parking-congestion \
  python -m parking_congestion predict --parking-id BHMBCCMKT01 --datetime "2026-07-02 09:00" --hours 8
```

Or with Compose:

```bash
docker compose run --rm parking-congestion python -m parking_congestion train --download
```

## Git Hygiene

The following local/generated artifacts are not committed:

- `.venv/`
- `__pycache__/`
- `.pytest_cache/`
- local dataset files such as `data/*.csv`
- trained model files such as `models/*.joblib`
- any `.env` file or API key
