from datetime import timedelta

from django.urls import reverse
from django.utils import timezone

from parking.models import Reservation

from .base import APIUnitTestBase


class ReservationLifecycleAPITests(APIUnitTestBase):
    def test_customer_can_create_list_update_and_delete_reservation(self):
        customer = self.make_user("CUSTOMER", suffix="reservation_customer")
        vehicle = self.make_vehicle(customer, plate_number="RES-001")
        parking = self.make_parking(name="Reservation Lot")
        slot = self.make_slot(parking, slot_number=3)
        start_time = timezone.now() + timedelta(hours=2)
        end_time = start_time + timedelta(hours=2)
        self.authenticate(customer)

        create_response = self.client.post(
            reverse("user_create_reservation"),
            {
                "parking_id": parking.parking_id,
                "vehicle_id": vehicle.vehicle_id,
                "start_time": start_time.isoformat(),
                "end_time": end_time.isoformat(),
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, 201)
        reservation = Reservation.objects.get(customer=customer)
        self.assertEqual(reservation.vehicle, vehicle)
        self.assertEqual(reservation.slot, slot)
        self.assertEqual(reservation.status, "PENDING")

        active_response = self.client.get(reverse("user_active_reservations"))
        self.assertEqual(active_response.status_code, 200)
        self.assertEqual(active_response.data["count"], 1)

        update_response = self.client.patch(
            reverse("user_update_reservation", args=[reservation.reservation_id]),
            {"status": "CONFIRMED"},
            format="json",
        )
        self.assertEqual(update_response.status_code, 200)

        reservation.refresh_from_db()
        self.assertEqual(reservation.status, "CONFIRMED")

        history_response = self.client.get(reverse("user_reservations_history"))
        self.assertEqual(history_response.status_code, 200)
        self.assertEqual(history_response.data["count"], 1)

        slot.status = "OCCUPIED"
        slot.save(update_fields=["status"])
        delete_response = self.client.delete(
            reverse("user_delete_reservation", args=[reservation.reservation_id])
        )

        self.assertEqual(delete_response.status_code, 204)
        self.assertFalse(Reservation.objects.filter(pk=reservation.pk).exists())

        slot.refresh_from_db()
        self.assertEqual(slot.status, "AVAILABLE")
