from django.urls import reverse

from .base import APIUnitTestBase


class ProfileAPITests(APIUnitTestBase):
    def test_authenticated_user_can_read_and_update_profile(self):
        user = self.make_user("CUSTOMER", suffix="profile_customer")
        self.authenticate(user)

        read_response = self.client.get(reverse("profile"))

        self.assertEqual(read_response.status_code, 200)
        self.assertEqual(read_response.data["data"]["username"], user.username)
        self.assertEqual(read_response.data["data"]["role"], "CUSTOMER")

        patch_response = self.client.patch(
            reverse("profile"),
            {
                "first_name": "Ali",
                "last_name": "Testi",
                "phone_number": "09900000002",
            },
            format="json",
        )

        self.assertEqual(patch_response.status_code, 200)
        self.assertEqual(patch_response.data["status"], "success")

        user.refresh_from_db()
        self.assertEqual(user.first_name, "Ali")
        self.assertEqual(user.last_name, "Testi")
        self.assertEqual(user.phone_number, "09900000002")
