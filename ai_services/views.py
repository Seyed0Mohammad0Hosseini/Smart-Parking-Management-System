from __future__ import annotations

from datetime import timedelta

from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from parking.models import Parking

from .serializers import (
    CongestionPredictionRequestSerializer,
    PlateRecognitionRequestSerializer,
)
from .services import (
    AIServiceError,
    predict_congestion,
    recognize_plate,
    service_health,
)


def _parking_for_user(user, requested_id: int | None) -> Parking:
    role_name = getattr(getattr(user, "role", None), "role_name", None)

    if role_name == "OPERATOR":
        parking = getattr(getattr(user, "operator_profile", None), "parking", None)
        if parking is None:
            raise AIServiceError("برای این اپراتور پارکینگی تعیین نشده است.", 400)
        if requested_id and requested_id != parking.parking_id:
            raise AIServiceError("اپراتور فقط به پارکینگ محل خدمت خود دسترسی دارد.", 403)
        return parking

    queryset = Parking.objects.all()
    if role_name == "MANAGER":
        queryset = queryset.filter(managers__manager__user=user)
    elif role_name == "CUSTOMER":
        queryset = queryset.filter(is_open=True)

    if requested_id is None:
        raise AIServiceError("شناسه پارکینگ الزامی است.", 400)
    return get_object_or_404(queryset.distinct(), parking_id=requested_id)


def _live_occupancy_predictions(parking, when, hours, interval_minutes):
    capacity = max(int(parking.total_capacity), 1)
    occupied = min(parking.traffic_records.filter(status="INSIDE").count(), capacity)
    percent = round(occupied / capacity * 100, 2)

    if percent < 35:
        level = "low"
    elif percent < 70:
        level = "medium"
    elif percent < 90:
        level = "high"
    else:
        level = "very_high"

    return [
        {
            "parking_id": str(parking.parking_id),
            "datetime": (when + timedelta(minutes=index * interval_minutes)).isoformat(),
            "capacity": capacity,
            "congestion_percent": percent,
            "estimated_occupied_spaces": occupied,
            "estimated_free_spaces": capacity - occupied,
            "level": level,
        }
        for index in range(hours)
    ]


class AIServiceStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            {
                "plate_recognition": service_health(
                    settings.PLATE_RECOGNITION_SERVICE_URL
                ),
                "congestion_estimator": service_health(
                    settings.CONGESTION_SERVICE_URL
                ),
            }
        )

class PlateRecognitionView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        serializer = PlateRecognitionRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = recognize_plate(serializer.validated_data["image"])
        except AIServiceError as error:
            return Response(
                {"detail": error.detail, "service": "plate_recognition"},
                status=error.status_code,
            )
        return Response(result, status=status.HTTP_200_OK)


class CongestionPredictionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = CongestionPredictionRequestSerializer(
            data=request.query_params
        )
        serializer.is_valid(raise_exception=True)
        values = serializer.validated_data

        try:
            parking = _parking_for_user(request.user, values.get("parking_id"))
        except AIServiceError as error:
            return Response({"detail": error.detail}, status=error.status_code)

        source = "model"
        model_ready = True
        fallback_reason = None
        try:
            service_result = predict_congestion(
                parking_id=str(parking.parking_id),
                capacity=parking.total_capacity,
                when=values["when"].isoformat(),
                hours=values["hours"],
                interval_minutes=values["interval_minutes"],
            )
            predictions = service_result.get("predictions", service_result)
        except AIServiceError as error:
            if error.status_code < 500:
                return Response({"detail": error.detail}, status=error.status_code)
            source = "live_occupancy"
            model_ready = False
            fallback_reason = error.detail
            predictions = _live_occupancy_predictions(
                parking,
                values["when"],
                values["hours"],
                values["interval_minutes"],
            )

        return Response(
            {
                "parking": {
                    "id": parking.parking_id,
                    "name": parking.parking_name,
                    "capacity": parking.total_capacity,
                },
                "source": source,
                "model_ready": model_ready,
                "fallback_reason": fallback_reason,
                "predictions": predictions,
            }
        )
