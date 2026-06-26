from django.urls import path
from .views import NearbyParkingView

urlpatterns = [
    path('parkings/nearby/', NearbyParkingView.as_view(), name='nearby-parkings'),
]
