from datetime import time, timedelta
from decimal import Decimal

from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import (
    CustomerProfile,
    ManagerProfile,
    OperatorProfile,
    Role,
    User,
)
from parking.models import (
    ManagedParking,
    Parking,
    PricingRule,
    Reservation,
    Slot,
    TrafficRecord,
)
from vehicles.models import Vehicle


class APIUnitTestBase(APITestCase):
    password = "StrongPass123!"

    @classmethod
    def setUpTestData(cls):
        cls.admin_role = Role.objects.create(role_name="ADMIN")
        cls.manager_role = Role.objects.create(role_name="MANAGER")
        cls.operator_role = Role.objects.create(role_name="OPERATOR")
        cls.customer_role = Role.objects.create(role_name="CUSTOMER")

    def setUp(self):
        self._user_sequence = 0
        self._vehicle_sequence = 0

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def make_user(self, role_name="CUSTOMER", suffix=None, password=None, **fields):
        self._user_sequence += 1
        slug = suffix or f"{role_name.lower()}_{self._user_sequence}"
        role = Role.objects.get(role_name=role_name)

        user = User.objects.create_user(
            username=fields.pop("username", f"{slug}_user"),
            email=fields.pop("email", f"{slug}@example.com"),
            phone_number=fields.pop("phone_number", f"091{self._user_sequence:08d}"),
            password=password or self.password,
            role=role,
            **fields,
        )

        if role_name == "CUSTOMER":
            CustomerProfile.objects.get_or_create(user=user)
        elif role_name == "MANAGER":
            ManagerProfile.objects.get_or_create(user=user)
        elif role_name == "OPERATOR":
            OperatorProfile.objects.get_or_create(user=user)

        return user

    def make_parking(
        self,
        name="Central Parking",
        manager=None,
        latitude="35.68920000",
        longitude="51.38900000",
        total_capacity=100,
    ):
        return Parking.objects.create(
            parking_name=name,
            address=f"{name} address",
            total_capacity=total_capacity,
            manager=manager,
            latitude=latitude,
            longitude=longitude,
        )

    def assign_manager(self, manager, parking):
        return ManagedParking.objects.get_or_create(
            manager=manager.manager_profile,
            parking=parking,
        )[0]

    def make_slot(self, parking, slot_number=1, status="AVAILABLE", **fields):
        defaults = {
            "status": status,
            "slot_type": fields.pop("slot_type", "STANDARD"),
            "width": fields.pop("width", Decimal("2.50")),
            **fields,
        }
        slot, _ = Slot.objects.update_or_create(
            parking=parking,
            slot_number=slot_number,
            defaults=defaults,
        )
        return slot

    def make_vehicle(self, customer, plate_number=None, **fields):
        self._vehicle_sequence += 1
        return Vehicle.objects.create(
            customer=customer,
            plate_number=plate_number or f"TEST-{self._vehicle_sequence:03d}",
            vehicle_type=fields.pop("vehicle_type", "CAR"),
            color=fields.pop("color", "White"),
            brand=fields.pop("brand", "TestBrand"),
            is_default=fields.pop("is_default", True),
            **fields,
        )

    def make_pricing_rule(self, parking, price_per_hour=Decimal("50000.00")):
        return PricingRule.objects.create(
            parking=parking,
            hour_start=time(0, 0),
            hour_end=time(23, 59),
            price_per_hour=price_per_hour,
            peak_factor=Decimal("1.00"),
        )

    def make_reservation(
        self,
        customer,
        vehicle,
        slot,
        start_time=None,
        end_time=None,
        status="PENDING",
    ):
        start_time = start_time or timezone.now() + timedelta(hours=1)
        end_time = end_time or start_time + timedelta(hours=2)

        return Reservation.objects.create(
            customer=customer,
            vehicle=vehicle,
            slot=slot,
            start_time=start_time,
            end_time=end_time,
            status=status,
            total_price=Decimal("100000.00"),
            final_price=Decimal("100000.00"),
        )

    def make_traffic_record(self, vehicle, parking, operator, status="INSIDE"):
        return TrafficRecord.objects.create(
            vehicle=vehicle,
            parking=parking,
            entry_operator=operator,
            entry_time=timezone.now(),
            status=status,
        )

    def response_results(self, response):
        return response.data.get("results", response.data)
