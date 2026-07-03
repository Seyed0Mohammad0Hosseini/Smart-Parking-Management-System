from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response

from rest_framework.generics import CreateAPIView, DestroyAPIView

import logging

from rest_framework.views import APIView

from rest_framework.permissions import AllowAny, IsAuthenticated

from rest_framework_simplejwt.views import TokenObtainPairView

from django.shortcuts import get_object_or_404

from .models import User, OperatorProfile

from .serializers import (
    RegisterCustomerSerializer,
    CreateManagerSerializer,
    CreateOperatorSerializer,
    UserProfileSerializer,
    CustomTokenObtainPairSerializer,
    UpdateUserProfileSerializer,
    ParkingOperatorListSerializer,
    AssignOperatorSerializer,
    
)

from .permissions import IsAdmin, IsManager, IsOperator, IsCustomer, IsAdminOrManager

logger = logging.getLogger(__name__)

# ======================================================
# CUSTOMER REGISTER
# ======================================================
class RegisterCustomerView(CreateAPIView):

    serializer_class = RegisterCustomerSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        self.perform_create(serializer)

        return Response(
            {
                "status": "success",
                "message": "Registration completed successfully.",
                "data": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )

# ======================================================
# LOGIN
# ======================================================
class CustomTokenObtainPairView(TokenObtainPairView):

    serializer_class = CustomTokenObtainPairSerializer

# ======================================================
# PROFILE
# ======================================================
class ProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        serializer = UserProfileSerializer(request.user)

        return Response(
            {
                "status": "success",
                "data": serializer.data,
            }
        )
    
    @extend_schema(request=UpdateUserProfileSerializer)
    def patch(self, request):
        serializer = UpdateUserProfileSerializer(
            request.user, data=request.data, partial=True
        )
        
        serializer.is_valid(raise_exception=True)
        
        serializer.save()
        
        return Response(
            {
                "status": "success",
                "message": "Profile updated successfully.",
                "data": UserProfileSerializer(request.user).data
            },
            status=status.HTTP_200_OK
        )

# ======================================================
# CREATE MANAGER
# ONLY ADMIN
# ======================================================
class CreateManagerView(CreateAPIView):

    serializer_class = CreateManagerSerializer

    permission_classes = [IsAuthenticated, IsAdmin]

# ======================================================
# CREATE OPERATOR
# ONLY ADMIN OR MANAGER
# ======================================================

class CreateOperatorView(CreateAPIView):

    serializer_class = CreateOperatorSerializer

    permission_classes = [IsAuthenticated, IsAdminOrManager]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        return Response(
            {
                "status": "success",
                "message": f"Operator {user.username} registered and assigned to parking successfully."
            },
            status=status.HTTP_201_CREATED,
        )

# ======================================================
# DELETE ANY USER
# ONLY ADMIN
# ======================================================
class DeleteUserView(DestroyAPIView):
    queryset = User.objects.all()
    permission_classes = [IsAuthenticated, IsAdmin]
    lookup_field = "user_id"

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()

        if user.user_id == request.user.user_id:
            return Response(
                {"status": "error", "message": "Admin cannot delete their own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        username = user.username

        self.perform_destroy(user)
        logger.info(f"User {username} deleted by admin {request.user.username}.")

        return Response(status=status.HTTP_204_NO_CONTENT)

# ======================================================
# SOFT DELETE OPERATOR (DEACTIVATE)
# ADMIN OR MANAGER
# ======================================================
class SoftDeleteOperatorView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrManager]

    def delete(self, request, user_id, *args, **kwargs):
        from django.shortcuts import get_object_or_404
        user = get_object_or_404(User, user_id=user_id)

        if getattr(user.role, 'role_name', None) != 'OPERATOR':
            return Response(
                {"status": "error", "message": "You can only soft-delete operators."},
                status=status.HTTP_400_BAD_REQUEST,
            )
            
        if user.user_id == request.user.user_id:
            return Response(
                {"status": "error", "message": "Cannot delete your own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        username = user.username
        user.is_active = False
        user.save()
        logger.info(f"Operator {username} deactivated (soft deleted) by {request.user.username}.")

        return Response({"status": "success", "message": f"Operator {username} deactivated successfully."}, status=status.HTTP_200_OK)

# ======================================================
# DELETE OWN ACCOUNT
# CUSTOMER / MANAGER / OPERATOR
# ======================================================
class DeleteOwnAccountView(APIView):

    permission_classes = [IsAuthenticated]

    def delete(self, request):

        request.user.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)

# ======================================================
# TEST DASHBOARDS
# ======================================================
class ManagerDashboardView(APIView):

    permission_classes = [IsAuthenticated, IsManager]

    def get(self, request):

        return Response(
            {"status": "success", "message": f"Welcome Manager {request.user.username}"}
        )

class OperatorPanelView(APIView):

    permission_classes = [IsAuthenticated, IsOperator]

    def get(self, request):

        return Response(
            {
                "status": "success",
                "message": f"Welcome Operator {request.user.username}",
            }
        )

class CustomerPanelView(APIView):

    permission_classes = [IsAuthenticated, IsCustomer]

    def get(self, request):

        return Response(
            {"status": "success", "message": f"Welcome {request.user.username}"}
        )

# ======================================================
# LIST PARKING OPERATORS (ONLY ASSIGNED MANAGER OR ADMIN)
# ======================================================
class ListParkingOperatorsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrManager]

    def get(self, request, parking_id):
        from parking.models import Parking, ManagedParking
        
        parking = get_object_or_404(Parking, pk=parking_id)
        
        if request.user.role.role_name == "MANAGER":
            is_assigned = ManagedParking.objects.filter(
                manager=request.user.manager_profile,
                parking=parking
            ).exists()
            
            if not is_assigned:
                return Response(
                    {"status": "error", "message": "You are not assigned to manage this parking and cannot view its operators."},
                    status=status.HTTP_403_FORBIDDEN
                )
        
        operators = User.objects.filter(
            role__role_name="OPERATOR",
            operator_profile__parking=parking
        )
        
        serializer = ParkingOperatorListSerializer(operators, many=True)
        return Response(
            {
                "status": "success",
                "parking_name": parking.parking_name,
                "data": serializer.data
            },
            status=status.HTTP_200_OK
        )
        
# ======================================================
# ASSIGN OPERATOR TO PARKING (ONLY ASSIGNED MANAGER OR ADMIN)
# ======================================================
class AssignOperatorToParkingView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrManager]

    def post(self, request, parking_id):
        from parking.models import Parking, ManagedParking
        
        parking = get_object_or_404(Parking, pk=parking_id)
        
        if request.user.role.role_name == "MANAGER":
            is_primary = (parking.manager.user_id == request.user.user_id)
            is_assigned = ManagedParking.objects.filter(
                manager=request.user.manager_profile,
                parking=parking
            ).exists()
            
            if not (is_primary or is_assigned):
                return Response(
                    {"status": "error", "message": "You are not assigned to manage this parking and cannot assign operators to it."},
                    status=status.HTTP_403_FORBIDDEN
                )
        
        serializer = AssignOperatorSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        operator_id = serializer.validated_data["operator_id"]
        
        operator_user = get_object_or_404(User, pk=operator_id, role__role_name="OPERATOR")
        operator_profile = operator_user.operator_profile
        operator_profile.parking = parking
        operator_profile.save()
        logger.info(f"Operator {operator_user.username} assigned to parking '{parking.parking_name}' by {request.user.username}.")
        
        return Response(
            {
                "status": "success",
                "message": f"Operator {operator_user.username} successfully assigned to parking '{parking.parking_name}'."
            },
            status=status.HTTP_200_OK
        )

class ListAllOperatorsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrManager]

    def get(self, request):
        from django.db.models import Q
        if getattr(request.user.role, 'role_name', None) == 'ADMIN':
            operators = OperatorProfile.objects.select_related('user', 'parking').filter(user__is_active=True)
        else:
            operators = OperatorProfile.objects.select_related('user', 'parking').filter(
                (Q(parking__manager=request.user) | Q(parking__managers__manager__user=request.user)) & Q(user__is_active=True)
            ).distinct()

        data = []
        for op in operators:
            full_name = f"{op.user.first_name or ''} {op.user.last_name or ''}".strip()
            data.append({
                "id": str(op.user.user_id),
                "name": full_name if full_name else op.user.username,
                "username": op.user.username,
                "phone": getattr(op.user, 'phone_number', ''),
                "email": op.user.email,
                "parkingLotId": str(op.parking.parking_id) if op.parking else None,
                "parkingLotName": op.parking.parking_name if op.parking else None,
                "shift": op.shift_work.lower() if op.shift_work else 'morning',
                "rating": 5.0,
                "startDate": op.user.date_joined.strftime('%Y-%m-%d'),
                "avatar": request.build_absolute_uri(op.user.avatar.url) if op.user.avatar else None
            })
        return Response({"success": True, "data": data})

class UpdateOperatorView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrManager]

    def patch(self, request, operator_id):
        try:
            operator = OperatorProfile.objects.get(user__id=operator_id)
            if getattr(request.user.role, 'name', None) == 'MANAGER' and (not operator.parking or operator.parking.manager != request.user):
                return Response({"detail": "شما اجازه ویرایش این اپراتور را ندارید."}, status=403)
                
            user = operator.user
            data = request.data
            
            if 'phone' in data: user.phone_number = data['phone']
            if 'email' in data: user.email = data['email']
            if 'name' in data:
                parts = data['name'].split()
                user.first_name = parts[0]
                user.last_name = " ".join(parts[1:]) if len(parts) > 1 else ""
            if 'username' in data: user.username = data['username']
            user.save()
            
            if 'shift' in data:
                operator.shift_type = data['shift'].upper()
            if 'parkingLotId' in data:
                from parking.models import Parking
                try:
                    parking = Parking.objects.get(parking_id=data['parkingLotId'])
                    operator.parking = parking
                except Parking.DoesNotExist:
                    pass
            operator.save()
            
            return Response({"success": True})
        except OperatorProfile.DoesNotExist:
            return Response({"detail": "اپراتور یافت نشد."}, status=404)