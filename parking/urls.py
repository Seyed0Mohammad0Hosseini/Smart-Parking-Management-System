from django.urls import path
from .views import (
    NearbyParkingView,
    ParkingListCreateView,
    ParkingRetrieveUpdateView,
    VehicleEntryView,
    VehicleExitView,
    TrafficHistoryView,
    UserActiveReservationsView,
    UserReservationsHistoryView,
    UserCreateReservationView
)

urlpatterns = [
    # Parking management
    path('parkings/nearby/', NearbyParkingView.as_view(), name='nearby-parkings'),
    path('parkings/', ParkingListCreateView.as_view(), name='parking_list_create'),
    path('parkings/<int:parking_id>/', ParkingRetrieveUpdateView.as_view(), name='parking_retrieve_update'),
    # Traffic management (Operator only)
    path('traffic/entry/', VehicleEntryView.as_view(), name='traffic_entry'),
    path('traffic/exit/', VehicleExitView.as_view(), name='traffic_exit'),
    path('traffic/history/', TrafficHistoryView.as_view(), name='traffic_history'),
    path('my/active-reservations/', UserActiveReservationsView.as_view(), name='user_active_reservations'),
    path('my/reservations/history/', UserReservationsHistoryView.as_view(), name='user_reservations_history'),
    path('reservations/', UserCreateReservationView.as_view(), name='user_create_reservation'),
]
