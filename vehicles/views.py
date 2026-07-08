from rest_framework import generics, permissions
from drf_spectacular.utils import extend_schema

from .models import Vehicle
from .serializers import VehicleSerializer


class IsCustomerUser(permissions.BasePermission):
    """
    Allows access only to authenticated users.
    """

    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated


@extend_schema(
    summary="List and create vehicles for current user",
    description=(
        "GET: Returns the list of vehicles owned by the authenticated user.\n"
        "POST: Creates a new vehicle for the authenticated user. "
        "The `customer` field is automatically set to the current user."
    ),
    responses={
        200: VehicleSerializer(many=True),  # GET
        201: VehicleSerializer,            # POST
    },
)
class MyVehiclesListCreateView(generics.ListCreateAPIView):
    """
    GET /api/vehicles/my/
        Returns all vehicles for the authenticated user.

    POST /api/vehicles/my/
        Creates a new vehicle for the authenticated user.
    """
    serializer_class = VehicleSerializer
    permission_classes = [IsCustomerUser]

    def get_queryset(self):
        return Vehicle.objects.filter(customer=self.request.user, is_active=True).order_by(
            '-is_default', 'created_at'
        )

    def perform_create(self, serializer):
        # Bind the new vehicle to the current user
        serializer.save(customer=self.request.user)


@extend_schema(
    summary="Retrieve, update or delete a vehicle of the current user",
    description=(
        "Allows the authenticated user to retrieve, update, or delete "
        "one of their own vehicles by ID."
    ),
    responses={
        200: VehicleSerializer,  # GET / PUT / PATCH
        204: None,               # DELETE
    },
)
class MyVehicleDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/vehicles/<vehicle_id>/
        Retrieve a single vehicle belonging to the authenticated user.

    PUT    /api/vehicles/<vehicle_id>/
    PATCH  /api/vehicles/<vehicle_id>/
        Update a vehicle (plate number, type, color, brand, is_default).

    DELETE /api/vehicles/<vehicle_id>/
        Soft delete a vehicle belonging to the authenticated user.
    """
    serializer_class = VehicleSerializer
    permission_classes = [IsCustomerUser]
    lookup_field = "vehicle_id"

    def get_queryset(self):
        # Restrict access to vehicles owned by the current user only
        return Vehicle.objects.filter(customer=self.request.user, is_active=True)

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save()
