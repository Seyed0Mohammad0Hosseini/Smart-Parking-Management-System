import logging

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiParameter, OpenApiTypes
from .models import Parking, ManagedParking, TrafficRecord, Reservation, Slot
from vehicles.models import Vehicle
from .serializers import (
    NearbyParkingSerializer,
    ParkingSerializer,
    VehicleEntrySerializer,
    VehicleExitSerializer,
    TrafficHistorySerializer,
    UserActiveReservationSerializer,
    UserReservationHistorySerializer,
    UserCreateReservationSerializer,
    SlotSerializer,
    SlotUpdateSerializer,
    UserUpdateReservationSerializer,
)
from .utils import haversine_distance

from rest_framework.generics import ListAPIView, ListCreateAPIView, RetrieveUpdateAPIView, CreateAPIView, UpdateAPIView, DestroyAPIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from accounts.permissions import IsAdminOrManager, IsOperator
from accounts.models import OperatorProfile

logger = logging.getLogger(__name__)


# ======================================================
# NEARBY PARKING (Public endpoint)
# ======================================================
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

    permission_classes = [AllowAny]

    def get(self, request, *args, **kwargs):
        # --- 1. Read and validate query parameters ---
        try:
            user_lat = float(request.query_params.get("lat"))
            user_lng = float(request.query_params.get("lng"))
        except (TypeError, ValueError):
            return Response(
                {"status": "error", "message": "عرض و طول جغرافیایی الزامی است و باید اعداد معتبر باشند."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not (-90 <= user_lat <= 90 and -180 <= user_lng <= 180):
            return Response(
                {"status": "error", "message": "مقادیر عرض یا طول جغرافیایی نامعتبر است."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            radius_km = float(request.query_params.get("radius", 3))
        except (TypeError, ValueError):
            radius_km = 3.0

        if radius_km <= 0 or radius_km > 50:
            return Response(
                {"status": "error", "message": "شعاع باید بزرگتر از صفر و حداکثر ۵۰ کیلومتر باشد."},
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
        return Response(
            {
                "status": "success",
                "count": len(results),
                "data": serializer.data,
            },
            status=status.HTTP_200_OK,
        )


# ======================================================
# LIST AND CREATE PARKING
# ======================================================
@extend_schema_view(
    get=extend_schema(summary="Get list of parkings"),
    post=extend_schema(summary="Create a new parking")
)
class ParkingListCreateView(ListCreateAPIView):
    serializer_class = ParkingSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdminOrManager()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        role_name = getattr(user.role, "role_name", None)
        if role_name == "ADMIN":
            return Parking.objects.all().order_by("parking_id")
        if role_name == "MANAGER":
            return Parking.objects.filter(managers__manager__user=user).order_by("parking_id")
        if role_name == "CUSTOMER":
            return Parking.objects.filter(is_open=True).order_by("parking_id")
        if role_name == "OPERATOR":
            return Parking.objects.filter(operators__user=user).order_by("parking_id")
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
    get=extend_schema(summary="Get parking details"),
    put=extend_schema(summary="Update parking"),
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


# ======================================================
# VEHICLE ENTRY REGISTRATION (Operator only)
# ======================================================
class VehicleEntryView(APIView):
    """
    POST /api/parking/traffic/entry/
    Register vehicle entry. Only accessible by Operators.
    """
    permission_classes = [IsAuthenticated, IsOperator]

    @extend_schema(
        summary="Register vehicle entry",
        request=VehicleEntrySerializer,
        responses={201: TrafficHistorySerializer},
    )
    @transaction.atomic
    def post(self, request):
        serializer = VehicleEntrySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        plate_number = serializer.validated_data['plate_number']

        # Validate operator has an assigned parking
        operator_profile = request.user.operator_profile
        if not operator_profile.parking:
            return Response(
                {"status": "error", "message": "شما به هیچ پارکینگی تخصیص داده نشده‌اید."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        parking = operator_profile.parking

        # Look up the vehicle by plate number
        vehicle = Vehicle.objects.get(plate_number=plate_number)

        # Check for duplicate active entry (global — vehicle can only be inside one parking)
        active_entry = TrafficRecord.objects.filter(
            vehicle=vehicle,
            status='INSIDE',
        ).first()

        if active_entry:
            return Response(
                {
                    "status": "error",
                    "message": f"This vehicle (plate: {plate_number}) already has an active entry "
                               f"in parking '{active_entry.parking.parking_name}' "
                               f"since {active_entry.entry_time.strftime('%Y-%m-%d %H:%M:%S')}.",
                },
                status=status.HTTP_409_CONFLICT,
            )

        # Create traffic record
        record = TrafficRecord.objects.create(
            vehicle=vehicle,
            entry_time=timezone.now(),
            entry_operator=request.user,
            parking=parking,
            status='INSIDE',
        )

        logger.info(
            f"Vehicle {plate_number} entered parking '{parking.parking_name}' "
            f"by operator {request.user.username}."
        )

        return Response(
            {
                "status": "success",
                "message": f"Vehicle {plate_number} entry registered successfully.",
                "data": TrafficHistorySerializer(record).data,
            },
            status=status.HTTP_201_CREATED,
        )


# ======================================================
# VEHICLE EXIT REGISTRATION (Operator only)
# ======================================================
class VehicleExitView(APIView):
    """
    POST /api/parking/traffic/exit/
    Register vehicle exit. Only accessible by Operators.
    """
    permission_classes = [IsAuthenticated, IsOperator]

    @extend_schema(
        summary="Register vehicle exit",
        request=VehicleExitSerializer,
        responses={200: TrafficHistorySerializer},
    )
    @transaction.atomic
    def post(self, request):
        serializer = VehicleExitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        plate_number = serializer.validated_data['plate_number']

        # Validate operator has an assigned parking
        operator_profile = request.user.operator_profile
        if not operator_profile.parking:
            return Response(
                {"status": "error", "message": "شما به هیچ پارکینگی تخصیص داده نشده‌اید."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        parking = operator_profile.parking

        # Find the latest active entry for this vehicle in this parking
        active_record = TrafficRecord.objects.filter(
            vehicle__plate_number=plate_number,
            parking=parking,
            status='INSIDE',
        ).select_related('vehicle', 'entry_operator').order_by('-entry_time').first()

        if not active_record:
            return Response(
                {
                    "status": "error",
                    "message": f"No active entry found for vehicle with plate '{plate_number}' "
                               f"in parking '{parking.parking_name}'.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # Register exit
        active_record.exit_time = timezone.now()
        active_record.exit_operator = request.user
        active_record.status = 'EXITED'
        active_record.save()

        logger.info(
            f"Vehicle {plate_number} exited parking '{parking.parking_name}' "
            f"by operator {request.user.username}."
        )

        return Response(
            {
                "status": "success",
                "message": f"Vehicle {plate_number} exit registered successfully.",
                "data": TrafficHistorySerializer(active_record).data,
            },
            status=status.HTTP_200_OK,
        )


# ======================================================
# TRAFFIC HISTORY (Operator only)
# ======================================================
class TrafficHistoryView(ListAPIView):
    """
    GET /api/parking/traffic/history/
    Returns paginated, filterable, searchable traffic history.
    Only accessible by Operators — scoped to their assigned parking.
    """
    serializer_class = TrafficHistorySerializer
    permission_classes = [IsAuthenticated, IsOperator]

    search_fields = ['vehicle__plate_number']
    ordering_fields = ['entry_time', 'exit_time', 'status', 'created_at']
    ordering = ['-entry_time']

    def get_queryset(self):
        operator_profile = self.request.user.operator_profile
        if not operator_profile.parking:
            return TrafficRecord.objects.none()

        qs = TrafficRecord.objects.filter(
            parking=operator_profile.parking,
        ).select_related('vehicle', 'entry_operator', 'exit_operator')

        # --- Manual filters from query params ---
        params = self.request.query_params

        # Filter by status (INSIDE / EXITED)
        status_filter = params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter.upper())

        # Filter by entry date range
        entry_date_from = params.get('entry_date_from')
        if entry_date_from:
            qs = qs.filter(entry_time__date__gte=entry_date_from)

        entry_date_to = params.get('entry_date_to')
        if entry_date_to:
            qs = qs.filter(entry_time__date__lte=entry_date_to)

        # Filter by exit date range
        exit_date_from = params.get('exit_date_from')
        if exit_date_from:
            qs = qs.filter(exit_time__date__gte=exit_date_from)

        exit_date_to = params.get('exit_date_to')
        if exit_date_to:
            qs = qs.filter(exit_time__date__lte=exit_date_to)

        # Filter by operator id
        operator_id = params.get('operator_id')
        if operator_id:
            qs = qs.filter(
                Q(entry_operator_id=operator_id) |
                Q(exit_operator_id=operator_id)
            )

        return qs

# ======================================================
# ADMIN DASHBOARD STATS
# ======================================================
class AdminDashboardStatsView(APIView):
    permission_classes = [IsAdminOrManager]

    def get(self, request):
        user = request.user
        
        from django.db.models import Q
        lots = Parking.objects.all()
        if getattr(user.role, 'role_name', None) == 'MANAGER':
            lots = lots.filter(Q(manager=user) | Q(managers__manager__user=user)).distinct()
        
        total_capacity = sum(lot.total_capacity for lot in lots if lot.is_open)
        total_occupied = sum(lot.traffic_records.filter(status='INSIDE').count() for lot in lots if lot.is_open)
        total_operators = OperatorProfile.objects.filter(parking__in=lots, user__is_active=True).count()
        
        reservations = Reservation.objects.filter(slot__parking__in=lots, status='COMPLETED')
        total_revenue = sum(res.final_price for res in reservations)
        
        return Response({
            "success": True,
            "data": {
                "totalLots": lots.count(),
                "totalCapacity": total_capacity,
                "totalOccupied": total_occupied,
                "totalOperators": total_operators,
                "totalRevenue": float(total_revenue),
                "occupancyRate": round((total_occupied / total_capacity * 100) if total_capacity > 0 else 0)
            }
        })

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
                vehicle = Vehicle.objects.get(pk=vehicle_id, customer=user)
            except Vehicle.DoesNotExist:
                raise ValidationError({"vehicle_id": "Vehicle not found for this user."})
        else:
            # اگر کاربر خودرو مشخص نکرده، اولین/پیش‌فرض خودرو را انتخاب کن
            vehicle = Vehicle.objects.filter(customer=user).order_by('id').first()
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

@extend_schema(
    summary="Update a parking slot (partial)",
    description=(
        "Operator or manager can update slot status/type/width. "
        "Supports partial updates via PATCH."
    ),
    request=SlotUpdateSerializer,
    responses={200: SlotSerializer},
)
class SlotPartialUpdateView(UpdateAPIView):
    """
    PATCH /api/parking/slots/<int:slot_id>/

    مثال Body:
    {
        "status": "AVAILABLE",
        "slot_type": "VIP"
    }

    فقط فیلدهای ارسال‌شده آپدیت می‌شوند.
    """
    serializer_class = SlotUpdateSerializer
    permission_classes = [IsAuthenticated]  # اگر می‌خواهی محدودتر کنی، مثلاً IsAdminOrManager یا IsOperator
    lookup_field = 'slot_id'

    def get_queryset(self):
        # این‌جا می‌توانی محدودیت روی پارکینگ/نقش کاربر اعمال کنی
        return Slot.objects.all()

    def partial_update(self, request, *args, **kwargs):
        """
        برای وضوح در Swagger و رفتار API، متد PATCH را صریحاً تعریف می‌کنیم.
        """
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)

@extend_schema(
    summary="Delete a reservation and free its slot",
    description=(
        "Deletes a reservation by ID and sets its slot status back to AVAILABLE. "
        "Only the owner of the reservation can delete it."
    ),
    responses={
        204: None,
        404: OpenApiTypes.OBJECT,
        403: OpenApiTypes.OBJECT,
    },
)
class UserReservationDeleteView(DestroyAPIView):
    """
    DELETE /api/parking/reservations/<int:reservation_id>/

    رفتار:
    - رزرو متعلق به کاربر فعلی را پیدا می‌کند.
    - slot مربوط به آن رزرو را آزاد می‌کند (status='AVAILABLE') — اگر منطق دیگری داری می‌توانی عوضش کنی.
    - خود رزرو را حذف می‌کند.
    """
    permission_classes = [IsAuthenticated]
    lookup_field = 'reservation_id'

    def get_queryset(self):
        # فقط رزروهای خود کاربر را اجازه می‌دهیم
        return Reservation.objects.filter(customer=self.request.user).select_related('slot')

    @transaction.atomic
    def perform_destroy(self, instance: Reservation):
        slot = instance.slot

        # آزاد کردن اسلات
        if slot.status != 'AVAILABLE':
            slot.status = 'AVAILABLE'
            slot.save(update_fields=['status'])

        # حذف خود رزرو
        instance.delete()

class UserReservationPayView(APIView):
    """
    POST /api/parking/reservations/<int:reservation_id>/pay/
    Simulates a payment. Sets PENDING reservation to CONFIRMED.
    """
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, reservation_id):
        try:
            reservation = Reservation.objects.get(
                reservation_id=reservation_id, 
                customer=request.user
            )
        except Reservation.DoesNotExist:
            return Response({'error': 'رزرو یافت نشد.'}, status=status.HTTP_404_NOT_FOUND)
        
        if reservation.status != 'PENDING':
            return Response({'error': 'این رزرو قابل پرداخت نیست.'}, status=status.HTTP_400_BAD_REQUEST)
        
        # In a real app we'd integrate payment gateways here
        # Simulated payment success:
        reservation.status = 'CONFIRMED'
        reservation.save(update_fields=['status'])
        
        return Response({'message': 'پرداخت با موفقیت انجام شد و رزرو شما تایید شد.'}, status=status.HTTP_200_OK)

@extend_schema(
    summary="Update an existing reservation (time & status)",
    description=(
        "Update start/end time and/or status of an existing reservation belonging to the current user. "
        "Recalculates pricing for the new time range and prevents overlapping reservations on the same slot."
    ),
    request=UserUpdateReservationSerializer,
    responses={200: UserUpdateReservationSerializer},
)
class UserReservationUpdateView(UpdateAPIView):
    serializer_class = UserUpdateReservationSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'reservation_id'

    def get_queryset(self):
        return Reservation.objects.filter(customer=self.request.user).select_related('slot')

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)
