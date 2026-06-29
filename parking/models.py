from django.core.exceptions import ValidationError
from django.core.exceptions import ValidationError

from django.db import models
from django.conf import settings

# ======================================================
# 7. PARKINGS 
# ======================================================
class Parking(models.Model):
    parking_id = models.AutoField(primary_key=True)
    parking_name = models.CharField(max_length=100)
    address = models.TextField()
    total_capacity = models.IntegerField(help_text='Total parking capacity')
    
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

    @property
    def occupied_capacity(self):
        """
        Calculates the total occupied capacity of this parking
        by counting all occupied slots across all floors.
        """
        return self.slots.filter(status='OCCUPIED').count()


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
        constraints = [
            models.UniqueConstraint(fields=['manager', 'parking'], name='uq_manager_parking'),
        ]

    def __str__(self):
        return f"Manager: {self.manager_id} -> Parking: {self.parking.parking_name}"
    

# ======================================================
# 8.5. FLOORS
# ======================================================
class Floor(models.Model):
    floor_id = models.AutoField(primary_key=True)
    parking = models.ForeignKey(
        Parking,
        on_delete=models.CASCADE,
        db_column='parking_id',
        related_name='floors'
    )
    floor_name = models.CharField(max_length=50, help_text='Name of the floor, e.g., Ground Floor, Floor -1')
    level_number = models.IntegerField(default=1, help_text='Numeric level for sorting, e.g., 0, 1, -1')
    total_capacity = models.IntegerField(help_text='Total capacity of this floor')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'floors'
        ordering = ['level_number']
        constraints = [
            models.UniqueConstraint(fields=['parking', 'floor_name'], name='uq_parking_floor_name'),
        ]

    def __str__(self):
        return f"{self.parking.parking_name} - {self.floor_name}"

    @property
    def occupied_capacity(self):
        """
        Calculates the occupied capacity of this specific floor.
        """
        return self.slots.filter(status='OCCUPIED').count()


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
    floor = models.ForeignKey(
        Floor,
        on_delete=models.CASCADE,
        db_column='floor_id',
        related_name='slots'
    )
    slot_number = models.CharField(max_length=20, help_text='Slot number e.g. A12')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='AVAILABLE', db_index=True)
    slot_type = models.CharField(max_length=20, choices=SLOT_TYPE_CHOICES, default='STANDARD')
    width = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text='Slot width in meters')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'slots'
        constraints = [
            models.UniqueConstraint(fields=['floor', 'slot_number'], name='uq_floor_slot_number'),
        ]

    def __str__(self):
        return f"{self.floor.floor_name} - {self.slot_number}"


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
    battery_level = models.IntegerField(default=100, help_text='Sensor battery percentage')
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
            raise ValidationError({'hour_end': 'زمان پایان باید بعد از زمان شروع باشد.'})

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
    gate_name = models.CharField(max_length=50, help_text='Gate name e.g. North Gate')
    gate_type = models.CharField(max_length=10, choices=GATE_TYPE_CHOICES)
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gates'

    def __str__(self):
        return f"{self.parking.parking_name} - {self.gate_name} ({self.get_gate_type_display()})"


# ======================================================
# 14. TRAFFIC RECORDS (Vehicle Entry/Exit)
# ======================================================
class TrafficRecord(models.Model):
    STATUS_CHOICES = [
        ('INSIDE', 'Inside'),
        ('EXITED', 'Exited'),
    ]

    record_id = models.AutoField(primary_key=True)

    vehicle = models.ForeignKey(
        'vehicles.Vehicle',
        on_delete=models.RESTRICT,
        db_column='vehicle_id',
        related_name='traffic_records',
        help_text='The vehicle associated with this traffic record',
    )

    entry_time = models.DateTimeField(help_text='Time the vehicle entered')
    exit_time = models.DateTimeField(null=True, blank=True, help_text='Time the vehicle exited')
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='INSIDE')

    entry_operator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.RESTRICT,
        related_name='traffic_entries',
        db_column='entry_operator_id',
        help_text='Operator who registered the entry',
    )
    exit_operator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        related_name='traffic_exits',
        db_column='exit_operator_id',
        help_text='Operator who registered the exit',
    )
    parking = models.ForeignKey(
        'parking.Parking',
        on_delete=models.CASCADE,
        db_column='parking_id',
        related_name='traffic_records',
        help_text='The parking lot where this record belongs',
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'traffic_records'
        indexes = [
            models.Index(fields=['vehicle', 'status'], name='idx_vehicle_status'),
            models.Index(fields=['entry_time'], name='idx_entry_time'),
            models.Index(fields=['exit_time'], name='idx_exit_time'),
            models.Index(fields=['parking', 'status'], name='idx_parking_status'),
        ]

    def __str__(self):
        return f"Traffic {self.record_id} - {self.vehicle.plate_number} ({self.status})"