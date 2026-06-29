from django.contrib import admin
from .models import (
    Parking, ManagedParking, Floor, Slot, Sensor,
    PricingRule, Reservation, Gate, TrafficRecord,
)


# ======================================================
# PARKING ADMIN
# ======================================================
@admin.register(Parking)
class ParkingAdmin(admin.ModelAdmin):
    list_display = ('parking_id', 'parking_name', 'address', 'total_capacity', 'is_open', 'created_at')
    search_fields = ('parking_name', 'address')
    list_filter = ('is_open',)


@admin.register(ManagedParking)
class ManagedParkingAdmin(admin.ModelAdmin):
    list_display = ('managed_parking_id', 'manager', 'parking', 'assigned_at')
    list_filter = ('parking',)


@admin.register(Floor)
class FloorAdmin(admin.ModelAdmin):
    list_display = ('floor_id', 'parking', 'floor_name', 'level_number', 'total_capacity')
    list_filter = ('parking',)


@admin.register(Slot)
class SlotAdmin(admin.ModelAdmin):
    list_display = ('slot_id', 'floor', 'slot_number', 'status', 'slot_type')
    list_filter = ('status', 'slot_type', 'floor')
    search_fields = ('slot_number', 'floor__floor_name')


@admin.register(Sensor)
class SensorAdmin(admin.ModelAdmin):
    list_display = ('sensor_id', 'slot', 'sensor_type', 'is_online', 'battery_level')
    list_filter = ('sensor_type', 'is_online')


@admin.register(PricingRule)
class PricingRuleAdmin(admin.ModelAdmin):
    list_display = ('rule_id', 'parking', 'day_of_week', 'hour_start', 'hour_end', 'price_per_hour', 'is_active')
    list_filter = ('parking', 'is_active')


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = ('reservation_id', 'customer', 'vehicle', 'slot', 'start_time', 'end_time', 'status')
    list_filter = ('status',)
    search_fields = ('customer__username',)


@admin.register(Gate)
class GateAdmin(admin.ModelAdmin):
    list_display = ('gate_id', 'parking', 'gate_name', 'gate_type', 'is_active')
    list_filter = ('gate_type', 'is_active', 'parking')


# ======================================================
# TRAFFIC RECORD ADMIN
# ======================================================
@admin.register(TrafficRecord)
class TrafficRecordAdmin(admin.ModelAdmin):
    list_display = (
        'record_id', 'get_plate_number', 'entry_time', 'exit_time',
        'status', 'entry_operator', 'exit_operator', 'parking',
    )
    list_filter = ('status', 'parking')
    search_fields = ('vehicle__plate_number', 'entry_operator__username', 'exit_operator__username')
    readonly_fields = ('created_at', 'updated_at')

    @admin.display(description='Plate Number')
    def get_plate_number(self, obj):
        return obj.vehicle.plate_number
