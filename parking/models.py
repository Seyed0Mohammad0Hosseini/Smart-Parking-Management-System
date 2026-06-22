from xml.dom import ValidationErr

from django.db import models
from django.conf import settings

# ======================================================
# 7. PARKINGS 
# ======================================================
class Parking(models.Model):
    parking_id = models.AutoField(primary_key=True)
    parking_name = models.CharField(max_length=100)
    address = models.TextField()
    total_capacity = models.IntegerField(help_text='ظرفیت کل پارکینگ')
    
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='manager_id',
        related_name='managed_parkings_direct'
    )
    
    latitude = models.DecimalField(max_digits=10, decimal_places=8, null=True, blank=True, db_index=True)
    longitude = models.DecimalField(max_digits=11, decimal_places=8, null=True, blank=True, db_index=True)
    
    is_open = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'parkings'

    def __str__(self):
        return self.parking_name


# ======================================================
# 8. MANAGED_PARKING
# ======================================================
class ManagedParking(models.Model):
    managed_parking_id = models.AutoField(primary_key=True)
    
    manager = models.ForeignKey(
        'accounts.ManagerProfile',
        on_delete=models.CASCADE,
        db_column='manager_id',
        related_name='assigned_parkings'
    )
    parking = models.ForeignKey(
        Parking,
        on_delete=models.CASCADE,
        db_column='parking_id',
        related_name='managers'
    )
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'managed_parking'

        unique_together = ('manager', 'parking')

    def __str__(self):
        return f"Manager: {self.manager_id} -> Parking: {self.parking.parking_name}"
    
# ======================================================
# 9. SLOTS 
# ======================================================
class Slot(models.Model):
    STATUS_CHOICES = [
        ('AVAILABLE', 'Available'),
        ('OCCUPIED', 'Occupied'),
        ('RESERVED', 'Reserved'),
        ('MAINTENANCE', 'Maintenance'),
    ]

    SLOT_TYPE_CHOICES = [
        ('STANDARD', 'Standard'),
        ('HANDICAP', 'Handicap'),
        ('EV_CHARGING', 'Electric Vehicle Charging'),
        ('VIP', 'VIP'),
    ]

    slot_id = models.AutoField(primary_key=True)

    parking = models.ForeignKey(
        Parking,
        on_delete=models.CASCADE,
        db_column='parking_id',
        related_name='slots'
    )
    slot_number = models.CharField(max_length=20, help_text='شماره جای پارک مثل A12')
    zone_name = models.CharField(max_length=50, null=True, blank=True, help_text='طبقه یا زون مثل طبقه -۱')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='AVAILABLE')
    slot_type = models.CharField(max_length=20, choices=SLOT_TYPE_CHOICES, default='STANDARD')
    width = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text='عرض جای پارک به متر')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'slots'
        unique_together = ('parking', 'slot_number')

    def __str__(self):
        return f"{self.parking.parking_name} - {self.slot_number} ({self.zone_name})"


# ======================================================
# 10. SENSORS 
# ======================================================
class Sensor(models.Model):
    SENSOR_TYPE_CHOICES = [
        ('ULTRASONIC', 'Ultrasonic'),
        ('CAMERA', 'Camera'),
        ('INFRARED', 'Infrared'),
    ]

    sensor_id = models.AutoField(primary_key=True)
    
    slot = models.OneToOneField(
        Slot,
        on_delete=models.CASCADE,
        db_column='slot_id',
        related_name='sensor'
    )
    sensor_type = models.CharField(max_length=30, choices=SENSOR_TYPE_CHOICES, default='ULTRASONIC')
    is_online = models.BooleanField(default=True)
    battery_level = models.IntegerField(default=100, help_text='درصد باتری سنسور')
    last_maintenance = models.DateField(null=True, blank=True)
    last_reading = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sensors'

    def __str__(self):
        return f"Sensor {self.sensor_id} on Slot {self.slot.slot_number}"
    
# ======================================================
# 11. PRICING_RULES 
# ======================================================
class PricingRule(models.Model):
    DAY_CHOICES = [
        (0, 'Saturday'),
        (1, 'Sunday'),
        (2, 'Monday'),
        (3, 'Tuesday'),
        (4, 'Wednesday'),
        (5, 'Thursday'),
        (6, 'Friday'),
    ]

    rule_id = models.AutoField(primary_key=True)
    
    parking = models.ForeignKey(
        Parking,
        on_delete=models.CASCADE,
        db_column='parking_id',
        related_name='pricing_rules'
    )
    
    day_of_week = models.IntegerField(choices=DAY_CHOICES, null=True, blank=True)
    hour_start = models.TimeField()
    hour_end = models.TimeField()
    price_per_hour = models.DecimalField(max_digits=10, decimal_places=2)
    peak_factor = models.DecimalField(max_digits=3, decimal_places=2, default=1.00)
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'pricing_rules'

    def clean(self):
        """
        پیاده‌سازی اعتبارسنجی CHECK (hour_start < hour_end) در سطح جنگو
        """
        if self.hour_start and self.hour_end and self.hour_start >= self.hour_end:
            raise ValidationErr({'hour_end': 'زمان پایان باید بعد از زمان شروع باشد.'})

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        day_str = dict(self.DAY_CHOICES).get(self.day_of_week, "All Days")
        return f"{self.parking.parking_name} - {day_str} ({self.hour_start} to {self.hour_end})"

# ======================================================
# 12. RESERVATIONS 
# ======================================================
class Reservation(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('CONFIRMED', 'Confirmed'),
        ('ACTIVE', 'Active'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
        ('EXPIRED', 'Expired'),
    ]

    reservation_id = models.AutoField(primary_key=True)
    
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.RESTRICT,
        db_column='customer_id',
        related_name='reservations'
    )
    vehicle = models.ForeignKey(
        'vehicles.Vehicle',
        on_delete=models.RESTRICT,
        db_column='vehicle_id',
        related_name='reservations'
    )
    slot = models.ForeignKey(
        'parking.Slot',
        on_delete=models.RESTRICT,
        db_column='slot_id',
        related_name='reservations'
    )
    
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    
    total_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    final_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'reservations'
        indexes = [
            models.Index(fields=['start_time', 'end_time'], name='idx_reservation_time'),
            models.Index(fields=['customer', 'status'], name='idx_customer_status'),
        ]

    def __str__(self):
        return f"Reservation {self.reservation_id} - Customer: {self.customer.username}"


# ======================================================
# 13. GATES 
# ======================================================
class Gate(models.Model):
    GATE_TYPE_CHOICES = [
        ('ENTRY', 'Entry'),
        ('EXIT', 'Exit'),
    ]

    gate_id = models.AutoField(primary_key=True)
    
    parking = models.ForeignKey(
        'parking.Parking',
        on_delete=models.CASCADE,
        db_column='parking_id',
        related_name='gates'
    )
    gate_name = models.CharField(max_length=50, help_text='نام گیت مثلا گیت شمالی')
    gate_type = models.CharField(max_length=10, choices=GATE_TYPE_CHOICES)
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gates'

    def __str__(self):
        return f"{self.parking.parking_name} - {self.gate_name} ({self.get_gate_type_display()})"