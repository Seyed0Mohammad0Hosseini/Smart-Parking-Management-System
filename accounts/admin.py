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
            "اطلاعات فردی",
            {"fields": ("first_name", "last_name", "email", "phone_number", "role")},
        ),
        (
            "دسترسی‌ها و وضعیت حساب",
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


# ======================================================
# INLINE PROFILES
# ======================================================


class CustomerProfileInline(admin.StackedInline):
    model = CustomerProfile
    can_delete = False
    verbose_name_plural = "پروفایل مشتری"


class ManagerProfileInline(admin.StackedInline):
    model = ManagerProfile
    can_delete = False
    verbose_name_plural = "پروفایل مدیر"


class OperatorProfileInline(admin.StackedInline):
    model = OperatorProfile
    can_delete = False
    verbose_name_plural = "پروفایل اپراتور"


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
    list_display = ("user", "department")
    search_fields = ("user__username", "department")


@admin.register(OperatorProfile)
class OperatorProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "shift_work")
    search_fields = ("user__username", "shift_work")
