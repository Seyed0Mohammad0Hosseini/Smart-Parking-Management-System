from rest_framework import status
from rest_framework.response import Response

from rest_framework.generics import (
CreateAPIView,
DestroyAPIView
)

from rest_framework.views import APIView

from rest_framework.permissions import (
AllowAny,
IsAuthenticated
)

from rest_framework_simplejwt.views import (
TokenObtainPairView
)

from django.shortcuts import get_object_or_404

from .models import User

from .serializers import (
    RegisterCustomerSerializer,
    CreateManagerSerializer,
    CreateOperatorSerializer,
    UserProfileSerializer,
    CustomTokenObtainPairSerializer
)

from .permissions import (
    IsAdmin,
    IsManager,
    IsOperator,
    IsCustomer,
    IsAdminOrManager
    )

# ======================================================

# CUSTOMER REGISTER

# ======================================================

class RegisterCustomerView(CreateAPIView):


    serializer_class = RegisterCustomerSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        self.perform_create(
            serializer
        )

        return Response(
            {
                "status": "success",
                "message": "ثبت نام با موفقیت انجام شد.",
                "data": serializer.data
            },
            status=status.HTTP_201_CREATED
        )


# ======================================================

# LOGIN

# ======================================================

class CustomTokenObtainPairView(
TokenObtainPairView
):


    serializer_class = (
        CustomTokenObtainPairSerializer
    )


# ======================================================

# PROFILE

# ======================================================

class ProfileView(APIView):


    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):

        serializer = UserProfileSerializer(
            request.user
        )

        return Response(
            serializer.data
        )


# ======================================================

# CREATE MANAGER

# ONLY ADMIN

# ======================================================

class CreateManagerView(
CreateAPIView
):


    serializer_class = (
        CreateManagerSerializer
    )

    permission_classes = [
        IsAuthenticated,
        IsAdmin
    ]


# ======================================================

# CREATE OPERATOR

# ONLY MANAGER

# ======================================================

class CreateOperatorView(
CreateAPIView
):


    serializer_class = (
        CreateOperatorSerializer
    )

    permission_classes = [
        IsAuthenticated,
        IsAdminOrManager
    ]


# ======================================================

# DELETE ANY USER

# ONLY ADMIN

# ======================================================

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
                {
                    "status": "error",
                    "message": "ادمین نمی‌تواند حساب خودش را حذف کند."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        username = user.username
        
        # اجرای حذف فیزیکی دیتابیس
        self.perform_destroy(user)

        return Response(
            {
                "status": "success",
                "message": f"کاربر {username} با موفقیت حذف شد."
            },
            status=status.HTTP_200_OK
        )

# ======================================================

# DELETE OWN ACCOUNT

# CUSTOMER / MANAGER / OPERATOR

# ======================================================

class DeleteOwnAccountView(
APIView
):


    permission_classes = [
        IsAuthenticated
    ]

    def delete(self, request):

        request.user.delete()

        return Response(
            {
                "status": "success",
                "message": "حساب کاربری شما حذف شد."
            }
        )


# ======================================================

# TEST DASHBOARDS

# ======================================================

class ManagerDashboardView(
APIView
):


    permission_classes = [
        IsAuthenticated,
        IsManager
    ]

    def get(self, request):

        return Response(
            {
                "status": "success",
                "message":
                f"Welcome Manager {request.user.username}"
            }
        )


class OperatorPanelView(
APIView
):


    permission_classes = [
        IsAuthenticated,
        IsOperator
    ]

    def get(self, request):

        return Response(
            {
                "status": "success",
                "message":
                f"Welcome Operator {request.user.username}"
            }
        )


class CustomerPanelView(
APIView
):


    permission_classes = [
        IsAuthenticated,
        IsCustomer
    ]

    def get(self, request):

        return Response(
            {
                "status": "success",
                "message":
                f"Welcome {request.user.username}"
            }
        )
