from django.urls import reverse

from parking.models import TrafficRecord

from .base import APIUnitTestBase


class TrafficLifecycleAPITests(APIUnitTestBase):
    def test_operator_can_register_entry_prevent_duplicate_exit_and_view_history(self):
        customer = self.make_user("CUSTOMER", suffix="traffic_customer")
        vehicle = self.make_vehicle(customer, plate_number="TRF-001")
        parking = self.make_parking(name="Traffic Lot")
        operator = self.make_user("OPERATOR", suffix="traffic_operator")
        operator.operator_profile.parking = parking
        operator.operator_profile.save(update_fields=["parking"])
        self.authenticate(operator)

        entry_response = self.client.post(
            reverse("traffic_entry"),
            {"plate_number": vehicle.plate_number.lower()},
            format="json",
        )

        self.assertEqual(entry_response.status_code, 201)
        record = TrafficRecord.objects.get(vehicle=vehicle)
        self.assertEqual(record.status, "INSIDE")
        self.assertEqual(record.parking, parking)
        self.assertEqual(record.entry_operator, operator)

        duplicate_response = self.client.post(
            reverse("traffic_entry"),
            {"plate_number": vehicle.plate_number},
            format="json",
        )
        self.assertEqual(duplicate_response.status_code, 409)

        exit_response = self.client.post(
            reverse("traffic_exit"),
            {"plate_number": vehicle.plate_number},
            format="json",
        )

        self.assertEqual(exit_response.status_code, 200)
        record.refresh_from_db()
        self.assertEqual(record.status, "EXITED")
        self.assertEqual(record.exit_operator, operator)
        self.assertIsNotNone(record.exit_time)

        history_response = self.client.get(reverse("traffic_history"))
        self.assertEqual(history_response.status_code, 200)
        self.assertEqual(history_response.data["count"], 1)
        self.assertEqual(
            history_response.data["results"][0]["plate_number"],
            vehicle.plate_number,
        )
