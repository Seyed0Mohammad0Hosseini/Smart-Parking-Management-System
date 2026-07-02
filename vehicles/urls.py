# vehicles/urls.py

from django.urls import path
from .views import MyVehiclesListCreateView, MyVehicleDetailView

urlpatterns = [
    # List & create vehicles for current user
    path("my/", MyVehiclesListCreateView.as_view(), name="my-vehicles"),

    # Retrieve / update / delete a specific vehicle of current user
    path("<int:vehicle_id>/", MyVehicleDetailView.as_view(), name="my-vehicle-detail"),
]
