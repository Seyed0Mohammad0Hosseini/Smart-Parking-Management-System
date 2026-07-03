from django.urls import path

from rest_framework_simplejwt.views import (
    TokenRefreshView,
)

from .views import (
    RegisterCustomerView,
    CustomTokenObtainPairView,
    ProfileView,
    CreateManagerView,
    CreateOperatorView,
    DeleteUserView,
    DeleteOwnAccountView,
    ManagerDashboardView,
    OperatorPanelView,
    CustomerPanelView,
    ListParkingOperatorsView,
    AssignOperatorToParkingView,
    ListAllOperatorsView,
    UpdateOperatorView,
    SoftDeleteOperatorView,
)

urlpatterns = [
    # ==================================================
    # AUTHENTICATION
    # ==================================================
    path("register/", RegisterCustomerView.as_view(), name="register"),
    # path("login/", CustomTokenObtainPairView.as_view(), name="login"),
    path("login/", CustomTokenObtainPairView.as_view(), name="login"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("profile/", ProfileView.as_view(), name="profile"),
    # ==================================================
    # USER MANAGEMENT
    # ==================================================
    path("create-manager/", CreateManagerView.as_view(), name="create_manager"),
    path("create-operator/", CreateOperatorView.as_view(), name="create_operator"),
    path("delete-user/<int:user_id>/", DeleteUserView.as_view(), name="delete_user"),
    path("delete-operator/<int:user_id>/", SoftDeleteOperatorView.as_view(), name="delete_operator"),
    path(
        "delete-own-account/", DeleteOwnAccountView.as_view(), name="delete_own_account"
    ),
    # ==================================================
    # TEST ROLE ACCESS
    # ==================================================
    path(
        "manager-dashboard/", ManagerDashboardView.as_view(), name="manager_dashboard"
    ),
    path("operator-panel/", OperatorPanelView.as_view(), name="operator_panel"),
    path("customer-panel/", CustomerPanelView.as_view(), name="customer_panel"),
    path(
        "managed-parkings/<int:parking_id>/operators/",
        ListParkingOperatorsView.as_view(),
        name="parking_operators_list",
    ),
    path(
        "managed-parkings/<int:parking_id>/assign-operator/",
        AssignOperatorToParkingView.as_view(),
        name="assign_operator_to_parking",
    ),
    path(
        "operators/",
        ListAllOperatorsView.as_view(),
        name="list_all_operators",
    ),
    path(
        "operator/<int:operator_id>/",
        UpdateOperatorView.as_view(),
        name="update_operator",
    ),
]
