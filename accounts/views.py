from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response

from rest_framework.generics import CreateAPIView, DestroyAPIView

from rest_framework.views import APIView

from rest_framework.permissions import AllowAny, IsAuthenticated

from rest_framework_simplejwt.views import TokenObtainPairView

from django.shortcuts import get_object_or_404

from .models import User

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
                "message": "ثبت نام با موفقیت انجام شد.",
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

        return Response(serializer.data)
    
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
                "message": "پروفایل شما با موفقیت بروزرسانی شد.",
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
                "message": f"با موفقیت ثبت و به پارکینگ متصل شد. {user.username}اپراتور "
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
                {"status": "error", "message": "ادمین نمی‌تواند حساب خودش را حذف کند."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        username = user.username

        self.perform_destroy(user)

        return Response(
            {"status": "success", "message": f"کاربر {username} با موفقیت حذف شد."},
            status=status.HTTP_200_OK,
        )

# ======================================================
# DELETE OWN ACCOUNT
# CUSTOMER / MANAGER / OPERATOR
# ======================================================
class DeleteOwnAccountView(APIView):

    permission_classes = [IsAuthenticated]

    def delete(self, request):

        request.user.delete()

        return Response({"status": "success", "message": "حساب کاربری شما حذف شد."})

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
                    {"status": "error", "message": "شما مدیریت این پارکینگ را بر عهده ندارید و اجازه دیدن اپراتورهای آن را ندارید."},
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
            is_assigned = ManagedParking.objects.filter(
                manager=request.user.manager_profile,
                parking=parking
            ).exists()
            
            if not is_assigned:
                return Response(
                    {"status": "error", "message": "شما مدیریت این پارکینگ را بر عهده ندارید و اجازه افزودن اپراتور به آن را ندارید."},
                    status=status.HTTP_403_FORBIDDEN
                )
        
        serializer = AssignOperatorSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        operator_id = serializer.validated_data["operator_id"]
        
        operator_user = User.objects.get(pk=operator_id)
        operator_profile = operator_user.operator_profile
        operator_profile.parking = parking
        operator_profile.save()
        
        return Response(
            {
                "status": "success",
                "message": f"اپراتور {operator_user.username} با موفقیت به پارکینگ «{parking.parking_name}» منتقل و منتسب شد."
            },
            status=status.HTTP_200_OK
        )