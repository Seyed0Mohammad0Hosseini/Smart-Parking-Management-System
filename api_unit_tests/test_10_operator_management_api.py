from django.urls import reverse

from accounts.models import OperatorProfile, User

from .base import APIUnitTestBase


class OperatorManagementAPITests(APIUnitTestBase):
    def test_assigned_manager_can_create_assign_and_list_parking_operators(self):
        manager = self.make_user("MANAGER", suffix="operator_manager")
        parking = self.make_parking(name="Operator Lot", manager=manager)
        self.assign_manager(manager, parking)
        self.authenticate(manager)

        create_response = self.client.post(
            reverse("create_operator"),
            {
                "username": "created_operator",
                "email": "created_operator@example.com",
                "phone_number": "09900000010",
                "password": self.password,
                "shift_work": "MORNING",
                "parking_id": parking.parking_id,
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, 201)
        created_operator = User.objects.get(username="created_operator")
        self.assertEqual(created_operator.role.role_name, "OPERATOR")
        self.assertEqual(created_operator.operator_profile.parking, parking)

        existing_operator = self.make_user("OPERATOR", suffix="existing_operator")
        assign_response = self.client.post(
            reverse("assign_operator_to_parking", args=[parking.parking_id]),
            {"operator_id": existing_operator.user_id},
            format="json",
        )

        self.assertEqual(assign_response.status_code, 200)
        profile = OperatorProfile.objects.get(user=existing_operator)
        self.assertEqual(profile.parking, parking)

        list_response = self.client.get(
            reverse("parking_operators_list", args=[parking.parking_id])
        )

        self.assertEqual(list_response.status_code, 200)
        returned_usernames = {item["username"] for item in list_response.data["data"]}
        self.assertSetEqual(
            returned_usernames,
            {"created_operator", existing_operator.username},
        )
