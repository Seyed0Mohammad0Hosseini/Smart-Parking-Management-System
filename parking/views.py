from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiParameter, OpenApiTypes
from .models import Parking, ManagedParking, Reservation, Slot
from vehicles.models import Vehicle
from .serializers import NearbyParkingSerializer, ParkingSerializer, UserActiveReservationSerializer, UserReservationHistorySerializer, UserCreateReservationSerializer
from .utils import haversine_distance

from rest_framework.generics import ListCreateAPIView, RetrieveUpdateAPIView, ListAPIView,  CreateAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q
# from django.shortcuts import get_object_or_404
from accounts.permissions import IsAdminOrManager 

def find_available_slot(parking_id, start_time, end_time):
    """
    اولین Slot آزاد را برای پارکینگ و بازه زمانی داده‌شده پیدا می‌کند.
    فقط Slotهایی که status = AVAILABLE دارند بررسی می‌شوند.

    اگر جای خالی وجود نداشته باشد، ValidationError می‌اندازد.
    """
    try:
        parking = Parking.objects.get(pk=parking_id)
    except Parking.DoesNotExist:
        raise ValidationError({"parking_id": "Parking not found."})

    # همه اسلات‌های آزاد این پارکینگ
    slots = Slot.objects.filter(
        parking=parking,
        status='AVAILABLE'
    ).order_by('slot_number')  # ترتیب دلخواه؛ این‌جا بر اساس شماره جای پارک

    for slot in slots:
        overlapping = Reservation.objects.filter(
            slot=slot,
            status__in=['PENDING', 'CONFIRMED', 'ACTIVE'],
            start_time__lt=end_time,
            end_time__gt=start_time,
        ).exists()

        if not overlapping:
            return slot

    # اگر به این‌جا رسیدیم، هیچ اسلات آزادی نداریم
    raise ValidationError({"detail": "No available parking slot for the selected time range."})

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

@extend_schema(
    summary="List active reservations of the current user",
    description=(
        "Returns a list of active reservations for the authenticated user. "
        "Active reservations are those with status PENDING, CONFIRMED, or ACTIVE."
    ),
    responses={200: UserActiveReservationSerializer(many=True)},
)
class UserActiveReservationsView(ListAPIView):
    """
    GET /api/parking/my/active-reservations/

    Returns all active reservations for the authenticated user.
    Active status includes: PENDING, CONFIRMED, ACTIVE.
    """
    serializer_class = UserActiveReservationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Reservation.objects.filter(
            customer=user,
            status__in=['PENDING', 'CONFIRMED', 'ACTIVE']
        ).select_related('slot', 'slot__parking', 'vehicle').order_by('start_time')

@extend_schema(
    summary="List reservation history of the current user",
    description=(
        "Returns a list of all reservations for the authenticated user, "
        "including past and current ones, regardless of status."
    ),
    responses={200: UserReservationHistorySerializer(many=True)},
)
class UserReservationsHistoryView(ListAPIView):
    """
    GET /api/parking/my/reservations/history/

    Returns all reservations of the authenticated user.
    Includes all statuses: PENDING, CONFIRMED, ACTIVE, COMPLETED, CANCELLED, EXPIRED.
    """
    serializer_class = UserReservationHistorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Reservation.objects.filter(
            customer=user
        ).select_related('slot', 'slot__parking', 'vehicle').order_by('-start_time')

@extend_schema(
    summary="Create a new reservation (auto-select first free slot)",
    description=(
        "User selects a parking and time range; backend automatically finds "
        "the first available slot in that parking for the selected time range. "
        "Vehicle can be specified by vehicle_id; otherwise the user's default/first vehicle is used."
    ),
    responses={201: UserCreateReservationSerializer},
)
class UserCreateReservationView(CreateAPIView):
    """
    POST /api/parking/reservations/

    Body:
    {
        "parking_id": <parking_id>,
        "start_time": "...",
        "end_time": "...",
        "vehicle_id": <optional_vehicle_id>
    }

    Backend will:
    - find the first free slot in that parking in the given time range
    - choose the vehicle (either given by vehicle_id or default/first of the user)
    - calculate prices and create a PENDING reservation
    """
    serializer_class = UserCreateReservationSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        user = self.request.user
        parking_id = serializer.validated_data['parking_id']
        start_time = serializer.validated_data['start_time']
        end_time = serializer.validated_data['end_time']
        vehicle_id = serializer.validated_data.get('vehicle_id')

        # انتخاب خودرو
        if vehicle_id:
            try:
                vehicle = Vehicle.objects.get(pk=vehicle_id, owner=user)
            except Vehicle.DoesNotExist:
                raise ValidationError({"vehicle_id": "Vehicle not found for this user."})
        else:
            # اگر کاربر خودرو مشخص نکرده، اولین/پیش‌فرض خودرو را انتخاب کن
            vehicle = Vehicle.objects.filter(owner=user).order_by('id').first()
            if not vehicle:
                raise ValidationError({"vehicle_id": "User has no registered vehicles."})

        # پیدا کردن اولین slot آزاد
        slot = find_available_slot(parking_id, start_time, end_time)

        # چک همپوشانی دوباره (به صورت دفاعی؛ هرچند find_available_slot خودش چک می‌کند)
        overlapping = Reservation.objects.filter(
            slot=slot,
            status__in=['PENDING', 'CONFIRMED', 'ACTIVE'],
            start_time__lt=end_time,
            end_time__gt=start_time,
        ).exists()
        if overlapping:
            # در حالت نادر که رزرو جدیدی بین find و create ثبت شده
            raise ValidationError({"detail": "Selected slot just became unavailable. Please try again."})

        serializer.save(
            customer=user,
            vehicle=vehicle,
            slot=slot,
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
