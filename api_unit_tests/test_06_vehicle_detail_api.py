from django.urls import reverse

from vehicles.models import Vehicle

from .base import APIUnitTestBase


class VehicleDetailAPITests(APIUnitTestBase):
    def test_customer_can_manage_only_their_own_vehicle(self):
        customer = self.make_user("CUSTOMER", suffix="vehicle_detail_owner")
        other_customer = self.make_user("CUSTOMER", suffix="vehicle_detail_other")
        own_vehicle = self.make_vehicle(customer, plate_number="OWN-001")
        other_vehicle = self.make_vehicle(other_customer, plate_number="NOPE-001")
        self.authenticate(customer)

        detail_url = reverse("my-vehicle-detail", args=[own_vehicle.vehicle_id])
        detail_response = self.client.get(detail_url)
        self.assertEqual(detail_response.status_code, 200)
        self.assertEqual(detail_response.data["plate_number"], "OWN-001")

        patch_response = self.client.patch(
            detail_url,
            {"brand": "IranKhodro", "color": "Silver"},
            format="json",
        )
        self.assertEqual(patch_response.status_code, 200)

        own_vehicle.refresh_from_db()
        self.assertEqual(own_vehicle.brand, "IranKhodro")
        self.assertEqual(own_vehicle.color, "Silver")

        other_url = reverse("my-vehicle-detail", args=[other_vehicle.vehicle_id])
        other_response = self.client.get(other_url)
        self.assertEqual(other_response.status_code, 404)

        delete_response = self.client.delete(detail_url)
        self.assertEqual(delete_response.status_code, 204)
        own_vehicle.refresh_from_db()
        self.assertFalse(own_vehicle.is_active)
        self.assertFalse(
            Vehicle.objects.filter(
                customer=customer,
                plate_number="OWN-001",
                is_active=True,
            ).exists()
        )
