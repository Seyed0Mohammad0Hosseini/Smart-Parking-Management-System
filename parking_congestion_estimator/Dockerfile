FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY pyproject.toml README.md ./
COPY src ./src
COPY data ./data
COPY models/.gitkeep ./models/.gitkeep

RUN pip install --upgrade pip \
    && pip install .

EXPOSE 8002

CMD ["uvicorn", "parking_congestion.api:app", "--host", "0.0.0.0", "--port", "8002"]
