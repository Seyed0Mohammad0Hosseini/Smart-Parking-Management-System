from django.urls import reverse

from vehicles.models import Vehicle

from .base import APIUnitTestBase


class VehicleListCreateAPITests(APIUnitTestBase):
    def test_authenticated_customer_can_create_and_list_only_their_vehicles(self):
        customer = self.make_user("CUSTOMER", suffix="vehicle_owner")
        other_customer = self.make_user("CUSTOMER", suffix="other_vehicle_owner")
        self.make_vehicle(other_customer, plate_number="OTHER-001")
        self.authenticate(customer)

        create_response = self.client.post(
            reverse("my-vehicles"),
            {
                "customer": other_customer.user_id,
                "plate_number": "MINE-001",
                "vehicle_type": "CAR",
                "color": "Blue",
                "brand": "Saipa",
                "is_default": True,
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, 201)
        vehicle = Vehicle.objects.get(plate_number="MINE-001")
        self.assertEqual(vehicle.customer, customer)

        list_response = self.client.get(reverse("my-vehicles"))

        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(list_response.data["count"], 1)
        self.assertEqual(list_response.data["results"][0]["plate_number"], "MINE-001")
