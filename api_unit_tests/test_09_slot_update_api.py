from decimal import Decimal

from django.urls import reverse

from .base import APIUnitTestBase


class SlotUpdateAPITests(APIUnitTestBase):
    def test_authenticated_user_can_partially_update_slot_status_type_and_width(self):
        user = self.make_user("MANAGER", suffix="slot_manager")
        parking = self.make_parking(name="Slot Lot", manager=user)
        slot = self.make_slot(parking, slot_number=7)
        self.authenticate(user)

        response = self.client.patch(
            reverse("slot_partial_update", args=[slot.slot_id]),
            {
                "status": "MAINTENANCE",
                "slot_type": "VIP",
                "width": "3.25",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        slot.refresh_from_db()
        self.assertEqual(slot.status, "MAINTENANCE")
        self.assertEqual(slot.slot_type, "VIP")
        self.assertEqual(slot.width, Decimal("3.25"))
