from django.contrib import admin
from accounts.models import User, Role, CustomerProfile, ManagerProfile, OperatorProfile


# ======================================================
# USER ADMIN CONFIGURATION
# ======================================================
@admin.register(User)
class CustomUserAdmin(admin.ModelAdmin):
    list_display = (
        "user_id",
        "username",
        "first_name",
        "last_name",
        "email",
        "phone_number",
        "role",
        "is_staff",
        "created_at",
    )

    search_fields = ("username", "email", "phone_number", "first_name", "last_name")

    list_filter = ("role", "is_staff", "is_superuser", "is_active")

    fieldsets = (
        (None, {"fields": ("username", "password")}),
        (
            "Personal Information",
            {"fields": ("first_name", "last_name", "email", "phone_number", "role")},
        ),
        (
            "Permissions and Account Status",
            {
                "fields": (
                    "is_staff",
                    "is_active",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
    )

    readonly_fields = ("created_at",)

    def save_model(self, request, obj, form, change):
        # Hash password if it's new or has been changed (not already hashed)
        if obj.password and not obj.password.startswith('pbkdf2_'):
            obj.set_password(obj.password)
            
        is_new = obj.pk is None
        
        super().save_model(request, obj, form, change)
        
        # Automatically create the corresponding profile when created via admin
        if is_new and obj.role:
            role_name = obj.role.role_name
            if role_name == 'CUSTOMER':
                CustomerProfile.objects.get_or_create(user=obj)
            elif role_name == 'MANAGER':
                ManagerProfile.objects.get_or_create(user=obj)
            elif role_name == 'OPERATOR':
                OperatorProfile.objects.get_or_create(user=obj)



# ======================================================
# INLINE PROFILES
# ======================================================


class CustomerProfileInline(admin.StackedInline):
    model = CustomerProfile
    can_delete = False
    verbose_name_plural = "Customer Profiles"


class ManagerProfileInline(admin.StackedInline):
    model = ManagerProfile
    can_delete = False
    verbose_name_plural = "Manager Profiles"


class OperatorProfileInline(admin.StackedInline):
    model = OperatorProfile
    can_delete = False
    verbose_name_plural = "Operator Profiles"


# ======================================================
# REGISTER OTHER MODELS
# ======================================================
@admin.register(Role)
class RoleAdmin(admin.ModelAdmin):
    list_display = ("role_name",)
    search_fields = ("role_name",)


@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ("user",)
    search_fields = ("user__username", "user__phone_number")


@admin.register(ManagerProfile)
class ManagerProfileAdmin(admin.ModelAdmin):
    list_display = ("user",)
    search_fields = ("user__username",)


@admin.register(OperatorProfile)
class OperatorProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "shift_work")
    search_fields = ("user__username", "shift_work")
