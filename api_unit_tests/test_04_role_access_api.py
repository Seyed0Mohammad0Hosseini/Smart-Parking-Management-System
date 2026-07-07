from django.urls import reverse

from .base import APIUnitTestBase


class RoleAccessAPITests(APIUnitTestBase):
    def test_dashboard_endpoints_allow_only_the_matching_role(self):
        manager = self.make_user("MANAGER", suffix="dashboard_manager")
        operator = self.make_user("OPERATOR", suffix="dashboard_operator")
        customer = self.make_user("CUSTOMER", suffix="dashboard_customer")

        self.authenticate(manager)
        manager_response = self.client.get(reverse("manager_dashboard"))
        self.assertEqual(manager_response.status_code, 200)
        self.assertIn(manager.username, manager_response.data["message"])

        self.authenticate(customer)
        blocked_response = self.client.get(reverse("manager_dashboard"))
        self.assertEqual(blocked_response.status_code, 403)

        self.authenticate(operator)
        operator_response = self.client.get(reverse("operator_panel"))
        self.assertEqual(operator_response.status_code, 200)
        self.assertIn(operator.username, operator_response.data["message"])

        self.authenticate(customer)
        customer_response = self.client.get(reverse("customer_panel"))
        self.assertEqual(customer_response.status_code, 200)
        self.assertIn(customer.username, customer_response.data["message"])
