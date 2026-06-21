from rest_framework.permissions import BasePermission


# ======================================================
# ADMIN
# ======================================================
class IsAdmin(BasePermission):
    message = "Only administrators can access this resource."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and getattr(request.user.role, "role_name", None) == "ADMIN"
        )


# ======================================================
# MANAGER
# ======================================================
class IsManager(BasePermission):
    message = "Only managers can access this resource."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and getattr(request.user.role, "role_name", None) == "MANAGER"
        )


# ======================================================
# OPERATOR
# ======================================================
class IsOperator(BasePermission):
    message = "Only operators can access this resource."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and getattr(request.user.role, "role_name", None) == "OPERATOR"
        )


# ======================================================
# CUSTOMER
# ======================================================
class IsCustomer(BasePermission):
    message = "Only customers can access this resource."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and getattr(request.user.role, "role_name", None) == "CUSTOMER"
        )


# ======================================================
# ADMIN OR MANAGER
# ======================================================
class IsAdminOrManager(BasePermission):
    message = "Only administrators or managers can access this resource."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and getattr(request.user.role, "role_name", None) in ["ADMIN", "MANAGER"]
        )


# ======================================================
# MANAGER OR OPERATOR
# ======================================================
class IsManagerOrOperator(BasePermission):
    message = "Only managers or operators can access this resource."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and getattr(request.user.role, "role_name", None) in ["MANAGER", "OPERATOR"]
        )
