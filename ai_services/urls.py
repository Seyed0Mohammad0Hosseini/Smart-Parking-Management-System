from django.urls import path

from .views import (
    AIServiceStatusView,
    CongestionPredictionView,
    PlateRecognitionView,
)


urlpatterns = [
    path("status/", AIServiceStatusView.as_view(), name="ai-service-status"),
    path(
        "plate-recognition/",
        PlateRecognitionView.as_view(),
        name="plate-recognition",
    ),
    path(
        "congestion/",
        CongestionPredictionView.as_view(),
        name="congestion-prediction",
    ),
]
