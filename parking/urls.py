from django.urls import path
from .views import NearbyParkingView, ParkingListCreateView, ParkingRetrieveUpdateView, UserActiveReservationsView, UserReservationsHistoryView, UserCreateReservationView

urlpatterns = [
    path('parkings/nearby/', NearbyParkingView.as_view(), name='nearby-parkings'),
    path('parkings/', ParkingListCreateView.as_view(), name='parking_list_create'),
    path('parkings/<int:parking_id>/', ParkingRetrieveUpdateView.as_view(), name='parking_retrieve_update'),
    path('my/active-reservations/', UserActiveReservationsView.as_view(), name='user_active_reservations'),
    path('my/reservations/history/', UserReservationsHistoryView.as_view(), name='user_reservations_history'),
    path('reservations/', UserCreateReservationView.as_view(), name='user_create_reservation'),
]
