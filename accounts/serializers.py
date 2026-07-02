from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import Role, CustomerProfile, ManagerProfile, OperatorProfile

User = get_user_model()

# ======================================================
# REGISTER CUSTOMER
# ======================================================
class RegisterCustomerSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True, required=True, validators=[validate_password]
    )

    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ["first_name", "last_name", "username", "email", "phone_number", "password"]


    def validate_email(self, value):

        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("This email is already registered.")

        return value

    def validate_username(self, value):

        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is already taken.")

        return value

    @transaction.atomic
    def create(self, validated_data):

        customer_role = Role.objects.get(role_name="CUSTOMER")

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            phone_number=validated_data["phone_number"],
            password=validated_data["password"],
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
            role=customer_role,
        )

        CustomerProfile.objects.create(user=user)

        return user

# ======================================================
# CREATE MANAGER
# ======================================================
class CreateManagerSerializer(serializers.ModelSerializer):

    password = serializers.CharField(write_only=True, validators=[validate_password])

    department = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ["username", "email", "phone_number", "password", "department"]

    @transaction.atomic
    def create(self, validated_data):

        department = validated_data.pop("department", None)

        manager_role = Role.objects.get(role_name="MANAGER")

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            phone_number=validated_data["phone_number"],
            password=validated_data["password"],
            role=manager_role,
        )

        ManagerProfile.objects.create(user=user, department=department)

        return user

# ======================================================
# CREATE OPERATOR
# ======================================================
class CreateOperatorSerializer(serializers.ModelSerializer):
 
    password = serializers.CharField(write_only=True, validators=[validate_password])
    shift_work = serializers.CharField(required=False, allow_blank=True)
    parking_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = User
        fields = ["username", "email", "phone_number", "password", "first_name", "last_name", "shift_work", "parking_id"]

    def validate_parking_id(self, value):
        from parking.models import Parking, ManagedParking
        
        request = self.context.get("request")
        
        if value is None:
            return value
            
        try:
            parking = Parking.objects.get(pk=value)
        except Parking.DoesNotExist:
            raise serializers.ValidationError("The specified parking lot was not found in the system.")
            
        if request and request.user.role.role_name == "MANAGER":
            has_access = ManagedParking.objects.filter(
                manager=request.user.manager_profile,
                parking=parking
            ).exists()
            
            if not has_access:
                raise serializers.ValidationError("You are not the manager of this parking and cannot register operators for it.")
                
        return value

    @transaction.atomic
    def create(self, validated_data):
        from parking.models import Parking
        
        shift_work = validated_data.pop("shift_work", None)
        parking_id = validated_data.pop("parking_id", None)

        parking = None
        if parking_id:
            parking = Parking.objects.get(pk=parking_id)

        operator_role = Role.objects.get(role_name="OPERATOR")

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            phone_number=validated_data["phone_number"],
            password=validated_data["password"],
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
            role=operator_role,
        )

        OperatorProfile.objects.create(
            user=user, 
            shift_work=shift_work, 
            parking=parking
        )

        return user

# ======================================================
# USER PROFILE
# ======================================================
class UserProfileSerializer(serializers.ModelSerializer):

    role = serializers.CharField(source="role.role_name", read_only=True)

    class Meta:
        model = User
        fields = ["user_id", "username", "email", "phone_number", "role", "created_at"]

# ======================================================
# CUSTOM JWT LOGIN
# ======================================================
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["user_id"] = user.user_id
        token["username"] = user.username
        token["role"] = user.role.role_name
        return token

    def validate(self, attrs):

        data = super().validate(attrs)

        data["user"] = {
            "user_id": self.user.user_id,
            "username": self.user.username,
            "email": self.user.email,
            "phone_number": self.user.phone_number,
            "role": self.user.role.role_name,
        }

        return data

# ======================================================
# UPDATE USER PROFILE
# ======================================================
class UpdateUserProfileSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True, required=False, validators=[validate_password]
    )

    class Meta:
        model = User
        fields = [
            "first_name",
            "last_name",
            "username",
            "email",
            "phone_number",
            "password",
        ]
        extra_kwargs = {
            "first_name": {"required": False, "allow_blank": True},
            "last_name": {"required": False, "allow_blank": True},
            "username": {"required": False},
            "email": {"required": False},
            "phone_number": {"required": False},
        }

    def validate_username(self, value):
        if (
            User.objects.filter(username=value)
            .exclude(user_id=self.instance.user_id)
            .exists()
        ):
            raise serializers.ValidationError(
                "This username is already taken by another user."
            )
        return value

    def validate_email(self, value):
        if (
            User.objects.filter(email=value)
            .exclude(user_id=self.instance.user_id)
            .exists()
        ):
            raise serializers.ValidationError(
                "This email is already taken by another user."
            )
        return value

    def validate_phone_number(self, value):
        if (
            User.objects.filter(phone_number=value)
            .exclude(user_id=self.instance.user_id)
            .exists()
        ):
            raise serializers.ValidationError(
                "This phone number is already taken by another user."
            )
        return value

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if password:
            instance.set_password(password)

        instance.save()
        return instance

# ======================================================
# LIST OPERATORS FOR PARKING
# ======================================================
class OperatorProfileDetailsSerializer(serializers.ModelSerializer):
    class Meta:
        model = OperatorProfile
        fields = ["shift_work", "hire_date", "salary"]

class ParkingOperatorListSerializer(serializers.ModelSerializer):
    profile_details = OperatorProfileDetailsSerializer(source="operator_profile", read_only=True)

    class Meta:
        model = User
        fields = ["user_id", "username", "email", "phone_number", "profile_details"]
        
# ======================================================
# ASSIGN EXISTING OPERATOR TO A PARKING
# ======================================================
class AssignOperatorSerializer(serializers.Serializer):
    operator_id = serializers.IntegerField(required=True, help_text="User ID of the operator")

    def validate_operator_id(self, value):
        if not User.objects.filter(pk=value, role__role_name="OPERATOR").exists():
            raise serializers.ValidationError("No operator found with this ID in the system.")
        return value
    
