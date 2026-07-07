from django.urls import reverse

from accounts.models import CustomerProfile, User

from .base import APIUnitTestBase


class CustomerRegistrationAPITests(APIUnitTestBase):
    def test_register_customer_creates_user_and_customer_profile(self):
        payload = {
            "username": "new_customer",
            "email": "new_customer@example.com",
            "phone_number": "09900000001",
            "password": self.password,
        }

        response = self.client.post(reverse("register"), payload, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "success")
        self.assertNotIn("password", response.data["data"])

        user = User.objects.get(username="new_customer")
        self.assertEqual(user.role.role_name, "CUSTOMER")
        self.assertTrue(user.check_password(self.password))
        self.assertTrue(CustomerProfile.objects.filter(user=user).exists())
