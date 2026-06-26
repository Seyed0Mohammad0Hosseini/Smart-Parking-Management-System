from django.db import models
from django.contrib.auth.models import (
    AbstractBaseUser,
    PermissionsMixin,
    BaseUserManager,
)


# ======================================================
# 1. ROLES MODEL
# ======================================================
class Role(models.Model):
    role_id = models.AutoField(primary_key=True)
    role_name = models.CharField(
        max_length=30, unique=True, help_text="ADMIN, MANAGER, OPERATOR, CUSTOMER"
    )
    description = models.CharField(
        max_length=255,
        null=True,
        blank=True,
        help_text="Role description and permissions",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "roles"

    def __str__(self):
        return self.role_name


# ======================================================
# USER MANAGER (Custom manager for handling user creation)
# ======================================================
class UserManager(BaseUserManager):
    def create_user(self, username, email, password=None, **extra_fields):
        """
        Creates and saves a User with the given username, email and password.
        """
        if not email:
            raise ValueError("The Email field must be set")
        if not username:
            raise ValueError("The Username field must be set")

        email = self.normalize_email(email)
        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)  # Automatically hashes the password safely
        user.save(using=self._db)
        return user

    def create_superuser(self, username, email, password=None, **extra_fields):
        # Set default flags for a superuser
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        # Automatically fetch or create the ADMIN role for this superuser
        # This prevents the NOT NULL constraint error on role_id
        from .models import Role  # Local import to avoid circular dependency

        admin_role, _ = Role.objects.get_or_create(role_name="ADMIN")
        extra_fields.setdefault("role", admin_role)

        return self.create_user(username, email, password, **extra_fields)


# ======================================================
# 2. USERS MODEL (Custom User implementing AbstractBaseUser)
# ======================================================
class User(AbstractBaseUser, PermissionsMixin):
    user_id = models.AutoField(primary_key=True)
    first_name = models.CharField(max_length=150, blank=True, null=True)
    last_name = models.CharField(max_length=150, blank=True, null=True)
    username = models.CharField(max_length=50, unique=True)
    email = models.EmailField(max_length=100, unique=True)
    phone_number = models.CharField(max_length=15)

    # ForeignKey to Role table matching the SQL schema
    role = models.ForeignKey(Role, on_delete=models.RESTRICT, db_column="role_id")

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(
        default=False
    )  # Required for Django admin/management access

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def date_joined(self):
        return self.created_at

    objects = UserManager()

    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = ["email"]

    class Meta:
        db_table = "users"

    def __str__(self):
        return self.username


# ======================================================
# 4. CUSTOMER_PROFILE
# ======================================================
class CustomerProfile(models.Model):
    TIER_CHOICES = [
        ("BRONZE", "Bronze"),
        ("SILVER", "Silver"),
        ("GOLD", "Gold"),
        ("PLATINUM", "Platinum"),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        primary_key=True,
        db_column="user_id",
        related_name="customer_profile",
    )
    wallet_balance = models.DecimalField(max_digits=15, decimal_places=2, default=0.00)
    loyalty_points = models.IntegerField(default=0)
    tier = models.CharField(max_length=20, choices=TIER_CHOICES, default="BRONZE")

    # String reference 'vehicles.Vehicle' prevents circular imports
    preferred_vehicle = models.ForeignKey(
        "vehicles.Vehicle",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="preferred_vehicle_id",
        related_name="preferred_by_customer",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "customer_profile"

    def __str__(self):
        return f"Customer Profile: {self.user.username}"


# ======================================================
# 5. MANAGER_PROFILE
# ======================================================
class ManagerProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        primary_key=True,
        db_column="user_id",
        related_name="manager_profile",
    )
    bonus_points = models.IntegerField(default=0)
    department = models.CharField(max_length=100, null=True, blank=True)
    hire_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "manager_profile"

    def __str__(self):
        return f"Manager Profile: {self.user.username}"


# ======================================================
# 6. OPERATOR_PROFILE
# ======================================================
# این بلوک کد را جایگزین کلاس OperatorProfile فعلی کنید:

class OperatorProfile(models.Model):
    SHIFT_CHOICES = [
        ("MORNING", "Morning"),
        ("EVENING", "Evening"),
        ("NIGHT", "Night"),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        primary_key=True,
        db_column="user_id",
        related_name="operator_profile",
    )
    
    parking = models.ForeignKey(
        "parking.Parking",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="parking_id",
        related_name="operators",
    )
    
    salary = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    shift_work = models.CharField(
        max_length=20, choices=SHIFT_CHOICES, null=True, blank=True
    )
    hire_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "operator_profile"

    def __str__(self):
        return f"Operator Profile: {self.user.username} - Parking: {self.parking.parking_name if self.parking else 'None'}"