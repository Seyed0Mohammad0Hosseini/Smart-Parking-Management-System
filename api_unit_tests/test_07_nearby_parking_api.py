from django.urls import reverse

from .base import APIUnitTestBase


class NearbyParkingAPITests(APIUnitTestBase):
    def test_nearby_parking_validates_coordinates_and_returns_nearby_lots(self):
        nearby = self.make_parking(
            name="Nearby Lot",
            latitude="35.70000000",
            longitude="51.40000000",
        )
        self.make_parking(
            name="Far Lot",
            latitude="36.70000000",
            longitude="52.40000000",
        )

        invalid_response = self.client.get(reverse("nearby-parkings"), {"lat": "bad"})
        self.assertEqual(invalid_response.status_code, 400)

        response = self.client.get(
            reverse("nearby-parkings"),
            {"lat": "35.70010000", "lng": "51.40010000", "radius": "2"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "success")
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["data"][0]["parking_id"], nearby.parking_id)
        self.assertIn("distance_km", response.data["data"][0])
