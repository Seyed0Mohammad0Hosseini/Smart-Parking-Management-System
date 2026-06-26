from django.urls import path
from .views import NearbyParkingView, ParkingListCreateView, ParkingRetrieveUpdateView

urlpatterns = [
    path('parkings/nearby/', NearbyParkingView.as_view(), name='nearby-parkings'),
    path('parkings/', ParkingListCreateView.as_view(), name='parking_list_create'),
    path('parkings/<int:parking_id>/', ParkingRetrieveUpdateView.as_view(), name='parking_retrieve_update'),
]
