from __future__ import annotations

import json
import uuid
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings


class AIServiceError(Exception):
    def __init__(self, detail: str, status_code: int = 503):
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


def _decode_json(raw: bytes) -> dict[str, Any]:
    if not raw:
        return {}
    payload = json.loads(raw.decode("utf-8"))
    return payload if isinstance(payload, dict) else {"result": payload}


def _error_detail(raw: bytes, fallback: str) -> str:
    try:
        detail = _decode_json(raw).get("detail")
    except (UnicodeDecodeError, json.JSONDecodeError):
        return fallback
    if isinstance(detail, list):
        return "، ".join(str(item) for item in detail)
    return str(detail or fallback)


def _request_json(request: Request, fallback: str) -> dict[str, Any]:
    try:
        with urlopen(request, timeout=settings.AI_SERVICE_TIMEOUT) as response:
            return _decode_json(response.read())
    except HTTPError as error:
        status_code = 503 if error.code >= 500 else error.code
        raise AIServiceError(_error_detail(error.read(), fallback), status_code) from error
    except (URLError, TimeoutError, OSError) as error:
        raise AIServiceError(fallback) from error
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise AIServiceError("پاسخ سرویس هوشمند معتبر نبود.") from error


def recognize_plate(image) -> dict[str, Any]:
    boundary = f"----SmartParking{uuid.uuid4().hex}"
    filename = str(image.name).replace('"', "")
    content_type = getattr(image, "content_type", "application/octet-stream")
    image.seek(0)
    image_bytes = image.read()
    body = b"".join(
        [
            f"--{boundary}\r\n".encode(),
            f'Content-Disposition: form-data; name="image"; filename="{filename}"\r\n'.encode(),
            f"Content-Type: {content_type}\r\n\r\n".encode(),
            image_bytes,
            f"\r\n--{boundary}--\r\n".encode(),
        ]
    )
    request = Request(
        f"{settings.PLATE_RECOGNITION_SERVICE_URL.rstrip('/')}/predict",
        data=body,
        method="POST",
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
    )
    return _request_json(request, "سرویس تشخیص پلاک در دسترس نیست.")


def predict_congestion(
    *,
    parking_id: str,
    capacity: int,
    when: str,
    hours: int,
    interval_minutes: int,
) -> dict[str, Any]:
    body = json.dumps(
        {
            "parking_id": parking_id,
            "capacity": capacity,
            "when": when,
            "hours": hours,
            "interval_minutes": interval_minutes,
        }
    ).encode("utf-8")
    request = Request(
        f"{settings.CONGESTION_SERVICE_URL.rstrip('/')}/predict",
        data=body,
        method="POST",
        headers={"Content-Type": "application/json"},
    )
    return _request_json(request, "سرویس تخمین شلوغی در دسترس نیست.")


def service_health(base_url: str) -> dict[str, Any]:
    request = Request(f"{base_url.rstrip('/')}/health", method="GET")
    try:
        with urlopen(
            request,
            timeout=min(settings.AI_SERVICE_TIMEOUT, 5),
        ) as response:
            payload = _decode_json(response.read())
            return {"reachable": True, **payload}
    except (HTTPError, URLError, TimeoutError, OSError, ValueError):
        return {"reachable": False, "ready": False}
