from django.urls import reverse

from .base import APIUnitTestBase


class LoginAPITests(APIUnitTestBase):
    def test_login_returns_jwt_tokens_and_user_payload(self):
        user = self.make_user("CUSTOMER", suffix="login_customer")

        response = self.client.post(
            reverse("login"),
            {"username": user.username, "password": self.password},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["user_id"], user.user_id)
        self.assertEqual(response.data["user"]["username"], user.username)
        self.assertEqual(response.data["user"]["role"], "CUSTOMER")
