from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiParameter, OpenApiTypes
from .models import Parking, ManagedParking
from .serializers import NearbyParkingSerializer, ParkingSerializer
from .utils import haversine_distance

from rest_framework.generics import ListCreateAPIView, RetrieveUpdateAPIView
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
# from django.shortcuts import get_object_or_404
from accounts.permissions import IsAdminOrManager 

@extend_schema(
    summary="Find nearby parking lots",
    description=(
        "This endpoint finds nearby parking lots based on the user's coordinates "
        "(lat, lng) within a given radius in kilometers and returns the results "
        "along with their distance in kilometers."
    ),
    parameters=[
        OpenApiParameter(
            name="lat",
            type=OpenApiTypes.FLOAT,
            location=OpenApiParameter.QUERY,
            required=True,
            description="User latitude (must be between -90 and 90)",
        ),
        OpenApiParameter(
            name="lng",
            type=OpenApiTypes.FLOAT,
            location=OpenApiParameter.QUERY,
            required=True,
            description="User longitude (must be between -180 and 180)",
        ),
        OpenApiParameter(
            name="radius",
            type=OpenApiTypes.FLOAT,
            location=OpenApiParameter.QUERY,
            required=False,
            description="Search radius in kilometers (default: 3, maximum: 50)",
        ),
    ],
    responses={
        200: NearbyParkingSerializer(many=True),
        400: OpenApiTypes.OBJECT,
    },
)

class NearbyParkingView(APIView):
    """
    GET /api/parkings/nearby/?lat=...&lng=...&radius=...

    lat, lng: required
    radius: optional (in kilometers, default is 3)
    """

    def get(self, request, *args, **kwargs):
        # --- 1. Read and validate query parameters ---
        try:
            user_lat = float(request.query_params.get("lat"))
            user_lng = float(request.query_params.get("lng"))
        except (TypeError, ValueError):
            return Response(
                {"detail": "lat and lng are required and must be valid numbers."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not (-90 <= user_lat <= 90 and -180 <= user_lng <= 180):
            return Response(
                {"detail": "Invalid latitude or longitude values."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            radius_km = float(request.query_params.get("radius", 3))
        except (TypeError, ValueError):
            radius_km = 3.0

        if radius_km <= 0 or radius_km > 50:
            return Response(
                {"detail": "radius must be greater than 0 and at most 50 kilometers."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # --- 2. Initial filtering using a bounding box ---
        delta_deg = radius_km / 111.0

        qs = Parking.objects.filter(
            latitude__isnull=False,
            longitude__isnull=False,
            latitude__gte=user_lat - delta_deg,
            latitude__lte=user_lat + delta_deg,
            longitude__gte=user_lng - delta_deg,
            longitude__lte=user_lng + delta_deg,
        )

        # --- 3. Compute exact distance with Haversine and apply final filter ---
        results = []
        for parking in qs:
            lat = float(parking.latitude)
            lng = float(parking.longitude)
            distance = haversine_distance(user_lat, user_lng, lat, lng)
            if distance <= radius_km:
                parking.distance_km = round(distance, 3)
                results.append(parking)

        # --- 4. Sort by distance ---
        results.sort(key=lambda p: p.distance_km)

        # --- 5. Serialize and return response ---
        serializer = NearbyParkingSerializer(results, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

# ======================================================
# LIST AND CREATE PARKING
# ======================================================
@extend_schema_view(
    get=extend_schema(summary="Get list of parkings"),
    post=extend_schema(summary="Create a new parking")
)
class ParkingListCreateView(ListCreateAPIView):
    serializer_class = ParkingSerializer
    permission_classes = [IsAuthenticated, IsAdminOrManager]

    def get_queryset(self):
        user = self.request.user
        if user.role.role_name == "ADMIN":
            return Parking.objects.all()
        elif user.role.role_name == "MANAGER":
            return Parking.objects.filter(managers__manager__user=user)
        return Parking.objects.none()

    @transaction.atomic
    def perform_create(self, serializer):
        user = self.request.user
        if user.role.role_name == "MANAGER":
            parking = serializer.save(manager=user)
            ManagedParking.objects.get_or_create(
                manager=user.manager_profile,
                parking=parking
            )
        else:
            serializer.save()

# ======================================================
# RETRIEVE AND UPDATE PARKING INFO
# ======================================================
@extend_schema_view(
    get=extend_schema(summary="Get informations of parking"),
    put=extend_schema(summary="Edit parking"),
)
class ParkingRetrieveUpdateView(RetrieveUpdateAPIView):
    serializer_class = ParkingSerializer
    permission_classes = [IsAuthenticated, IsAdminOrManager]
    lookup_field = 'parking_id'

    def get_queryset(self):
        user = self.request.user
        if user.role.role_name == "ADMIN":
            return Parking.objects.all()
        elif user.role.role_name == "MANAGER":
            return Parking.objects.filter(managers__manager__user=user)
        return Parking.objects.none()