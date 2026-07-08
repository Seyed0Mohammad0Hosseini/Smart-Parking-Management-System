from django.db import models
from django.conf import settings

# ======================================================
#  VEHICLES 
# ======================================================
class Vehicle(models.Model):
    VEHICLE_TYPES = [
        ('CAR', 'Car'),
        ('MOTORCYCLE', 'Motorcycle'),
        ('TRUCK', 'Truck'),
    ]

    vehicle_id = models.AutoField(primary_key=True)
    
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        db_column='customer_id',
        related_name='vehicles'
    )
    plate_number = models.CharField(max_length=20, help_text='Vehicle plate number')
    vehicle_type = models.CharField(max_length=20, choices=VEHICLE_TYPES, default='CAR')
    color = models.CharField(max_length=30, null=True, blank=True)
    brand = models.CharField(max_length=50, null=True, blank=True)
    is_default = models.BooleanField(default=False, help_text='Default vehicle for reservation')
    is_active = models.BooleanField(default=True, help_text='Set to False when the vehicle is soft-deleted')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'vehicles'
        constraints = [
            models.UniqueConstraint(
                fields=['plate_number'], 
                condition=models.Q(is_active=True), 
                name='unique_active_plate_number'
            )
        ]

    def __str__(self):
        return f"{self.plate_number} (Customer ID: {self.customer_id})"