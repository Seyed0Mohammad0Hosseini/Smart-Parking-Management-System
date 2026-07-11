from datetime import timedelta
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework import status

from ai_services.services import AIServiceError
from api_unit_tests.base import APIUnitTestBase


class AIServicesAPITests(APIUnitTestBase):
    def setUp(self):
        super().setUp()
        self.customer = self.make_user("CUSTOMER", suffix="ai_customer")
        self.operator = self.make_user("OPERATOR", suffix="ai_operator")
        self.parking = self.make_parking(name="AI Parking", total_capacity=80)
        self.operator.operator_profile.parking = self.parking
        self.operator.operator_profile.save(update_fields=["parking"])

    @patch("ai_services.views.recognize_plate")
    def test_customer_can_recognize_plate_from_uploaded_image(self, recognize):
        recognize.return_value = {
            "count": 1,
            "detector": "opencv_easyocr",
            "primary_plate": {
                "formatted_text": "ایران ۶۸ - ۳۴۵ ب ۱۲",
                "is_valid": True,
            },
            "plates": [],
        }
        self.authenticate(self.customer)

        image = SimpleUploadedFile(
            "plate.jpg",
            b"test-image-content",
            content_type="image/jpeg",
        )
        response = self.client.post(
            "/api/ai/plate-recognition/",
            {"image": image},
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        recognize.assert_called_once()

    def test_plate_recognition_rejects_unsupported_file_type(self):
        self.authenticate(self.customer)
        file = SimpleUploadedFile(
            "plate.txt",
            b"not-an-image",
            content_type="text/plain",
        )

        response = self.client.post(
            "/api/ai/plate-recognition/",
            {"image": file},
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    @patch("ai_services.views.predict_congestion")
    def test_customer_receives_model_congestion_prediction(self, predict):
        predict.return_value = {
            "predictions": [
                {
                    "parking_id": str(self.parking.parking_id),
                    "datetime": timezone.now().isoformat(),
                    "capacity": 80,
                    "congestion_percent": 42.5,
                    "estimated_occupied_spaces": 34,
                    "estimated_free_spaces": 46,
                    "level": "medium",
                }
            ]
        }
        self.authenticate(self.customer)

        response = self.client.get(
            "/api/ai/congestion/",
            {"parking_id": self.parking.parking_id, "hours": 1},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["source"], "model")
        self.assertTrue(response.data["model_ready"])
        self.assertEqual(response.data["predictions"][0]["level"], "medium")

    @patch("ai_services.views.predict_congestion")
    def test_congestion_falls_back_to_live_occupancy(self, predict):
        predict.side_effect = AIServiceError("model is training", 503)
        self.authenticate(self.customer)

        response = self.client.get(
            "/api/ai/congestion/",
            {"parking_id": self.parking.parking_id, "hours": 2},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["source"], "live_occupancy")
        self.assertFalse(response.data["model_ready"])
        self.assertEqual(len(response.data["predictions"]), 2)
        self.assertEqual(
            response.data["predictions"][0]["estimated_free_spaces"],
            self.parking.total_capacity,
        )

    @patch("ai_services.views.predict_congestion")
    def test_operator_prediction_uses_assigned_parking(self, predict):
        predict.return_value = {"predictions": []}
        self.authenticate(self.operator)

        response = self.client.get(
            "/api/ai/congestion/",
            {"when": (timezone.now() + timedelta(hours=1)).isoformat()},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["parking"]["id"], self.parking.parking_id)
        self.assertEqual(
            predict.call_args.kwargs["parking_id"],
            str(self.parking.parking_id),
        )

    def test_ai_endpoints_require_authentication(self):
        response = self.client.get(
            "/api/ai/congestion/",
            {"parking_id": self.parking.parking_id},
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
