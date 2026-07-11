from django.urls import reverse

from parking.models import ManagedParking, Parking

from .base import APIUnitTestBase


class ParkingManagementAPITests(APIUnitTestBase):
    def test_admin_sees_all_parkings_and_manager_is_scoped_to_assigned_lots(self):
        admin = self.make_user("ADMIN", suffix="parking_admin", is_staff=True)
        manager = self.make_user("MANAGER", suffix="parking_manager")
        assigned_parking = self.make_parking(name="Manager Lot", manager=manager)
        self.assign_manager(manager, assigned_parking)
        self.make_parking(name="Other Lot")

        self.authenticate(admin)
        admin_response = self.client.get(reverse("parking_list_create"))
        self.assertEqual(admin_response.status_code, 200)
        self.assertEqual(admin_response.data["count"], 2)

        self.authenticate(manager)
        manager_response = self.client.get(reverse("parking_list_create"))
        self.assertEqual(manager_response.status_code, 200)
        self.assertEqual(manager_response.data["count"], 1)
        self.assertEqual(
            manager_response.data["results"][0]["parking_id"],
            assigned_parking.parking_id,
        )

        create_response = self.client.post(
            reverse("parking_list_create"),
            {
                "parking_name": "Manager Created Lot",
                "address": "North Street",
                "total_capacity": 25,
                "latitude": "35.71000000",
                "longitude": "51.41000000",
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, 201)
        created = Parking.objects.get(parking_name="Manager Created Lot")
        self.assertEqual(created.manager, manager)
        self.assertTrue(
            ManagedParking.objects.filter(
                manager=manager.manager_profile,
                parking=created,
            ).exists()
        )

    def test_customer_can_list_only_open_parkings_but_cannot_create_one(self):
        customer = self.make_user("CUSTOMER", suffix="parking_customer")
        open_parking = self.make_parking(name="Open Customer Lot")
        closed_parking = self.make_parking(name="Closed Customer Lot")
        closed_parking.is_open = False
        closed_parking.save(update_fields=["is_open"])
        self.authenticate(customer)

        list_response = self.client.get(reverse("parking_list_create"))

        self.assertEqual(list_response.status_code, 200)
        ids = {item["parking_id"] for item in list_response.data["results"]}
        self.assertEqual(ids, {open_parking.parking_id})

        create_response = self.client.post(
            reverse("parking_list_create"),
            {
                "parking_name": "Forbidden Lot",
                "address": "Customer Street",
                "total_capacity": 10,
            },
            format="json",
        )
        self.assertEqual(create_response.status_code, 403)
