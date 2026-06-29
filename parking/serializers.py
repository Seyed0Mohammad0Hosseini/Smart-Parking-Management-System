from rest_framework import serializers
from django.utils import timezone
from .models import Parking, Floor, Slot, PricingRule, Reservation, TrafficRecord
from vehicles.models import Vehicle
from math import ceil

# ======================================================
# SERIALIZERS 
# ======================================================
class FloorSerializer(serializers.ModelSerializer):
    occupied_capacity = serializers.ReadOnlyField()

    class Meta:
        model = Floor
        fields = [
            'floor_id', 'parking', 'floor_name', 'level_number', 
            'total_capacity', 'occupied_capacity', 'created_at', 'updated_at'
        ]
        read_only_fields = ['floor_id', 'occupied_capacity', 'created_at', 'updated_at']


class ParkingSerializer(serializers.ModelSerializer):
    occupied_capacity = serializers.ReadOnlyField()

    class Meta:
        model = Parking
        fields = [
            'parking_id', 
            'parking_name', 
            'address', 
            'total_capacity', 
            'occupied_capacity',
            'manager', 
            'latitude', 
            'longitude', 
            'is_open', 
            'created_at', 
            'updated_at'
        ]
        read_only_fields = ['parking_id', 'created_at', 'updated_at']

class SlotSerializer(serializers.ModelSerializer):
    parking_name = serializers.ReadOnlyField(source='parking.parking_name')
    floor_name = serializers.ReadOnlyField(source='floor.floor_name')

    class Meta:
        model = Slot
        fields = ['slot_id', 'parking', 'floor', 'parking_name', 'floor_name', 'slot_number', 'status', 'slot_type']


# ======================================================
# SERIALIZER 
# ======================================================
class ReservationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reservation
        fields = [
            'reservation_id', 'customer', 'vehicle', 'slot', 
            'start_time', 'end_time', 'status', 
            'total_price', 'discount_amount', 'final_price'
        ]
        read_only_fields = ['total_price', 'discount_amount', 'final_price', 'status']

    def validate(self, attrs):
        """
        Validate the time range and check for overlapping reservations on the slot.
        """
        start_time = attrs.get('start_time')
        end_time = attrs.get('end_time')
        slot = attrs.get('slot')

        if start_time >= end_time:
            raise serializers.ValidationError({
                "end_time": "Reservation end time must be after start time."
            })

        if start_time < timezone.now():
            raise serializers.ValidationError({
                "start_time": "Cannot create a reservation in the past."
            })

        overlapping_reservations = Reservation.objects.filter(
            slot=slot,
            status__in=['PENDING', 'CONFIRMED', 'ACTIVE'], 
            start_time__lt=end_time,
            end_time__gt=start_time
        )

        if self.instance:
            overlapping_reservations = overlapping_reservations.exclude(pk=self.instance.pk)

        if overlapping_reservations.exists():
            raise serializers.ValidationError({
                "slot": "This parking slot is already reserved for the selected time range."
            })

        return attrs

    def create(self, validated_data):
        """
        Automatically calculate the price based on PricingRule for the parking lot.
        """
        slot = validated_data['slot']
        start_time = validated_data['start_time']
        end_time = validated_data['end_time']
        
        duration = end_time - start_time
        duration_hours = max(1, ceil(duration.total_seconds() / 3600.0))
        
        pricing_rule = PricingRule.objects.filter(
            parking=slot.parking, 
            is_active=True
        ).first()
        
        if pricing_rule:
            base_price = pricing_rule.price_per_hour * duration_hours
            total_price = base_price * pricing_rule.peak_factor
        else:
            total_price = duration_hours * 50000.0 
            
        validated_data['total_price'] = total_price
        validated_data['final_price'] = total_price 
        validated_data['status'] = 'PENDING'
        
        return super().create(validated_data)

class UserCreateReservationSerializer(serializers.ModelSerializer):
    # این فیلدها را فرانت‌اند می‌فرستد؛ با آن‌ها slot و vehicle را در ویو پیدا می‌کنیم
    parking_id = serializers.IntegerField(write_only=True)
    vehicle_id = serializers.IntegerField(write_only=True, required=False)

    class Meta:
        model = Reservation
        fields = [
            'reservation_id',
            'parking_id',      # فقط برای ورودی
            'vehicle_id',      # فقط برای ورودی
            'vehicle',         # پر می‌شود ولی برای فرانت read_only می‌ماند
            'slot',            # پر می‌شود ولی برای فرانت read_only می‌ماند
            'start_time',
            'end_time',
            'status',
            'total_price',
            'discount_amount',
            'final_price',
        ]
        read_only_fields = [
            'reservation_id',
            'vehicle',
            'slot',
            'status',
            'total_price',
            'discount_amount',
            'final_price',
        ]

    def validate(self, attrs):
        start_time = attrs.get('start_time')
        end_time = attrs.get('end_time')

        if start_time >= end_time:
            raise serializers.ValidationError({
                "end_time": "End time must be after start time."
            })

        if start_time < timezone.now():
            raise serializers.ValidationError({
                "start_time": "Cannot create reservation in the past."
            })

        # توجه: این‌جا دیگر slot نداریم، اسلات در ویو پیدا می‌شود؛
        # بنابراین چک همپوشانی رزروها در ویو انجام می‌شود.

        return attrs

    def create(self, validated_data):
        """
        این متد فرض می‌کند که ویو قبل از فراخوانی آن:
        - validated_data['slot']
        - validated_data['vehicle']
        - validated_data['customer']
        را تنظیم کرده است.
        """
        slot = validated_data['slot']
        start_time = validated_data['start_time']
        end_time = validated_data['end_time']

        duration = end_time - start_time
        duration_hours = max(1, ceil(duration.total_seconds() / 3600.0))

        pricing_rule = PricingRule.objects.filter(
            parking=slot.parking,
            is_active=True
        ).first()

        if pricing_rule:
            base_price = pricing_rule.price_per_hour * duration_hours
            total_price = base_price * pricing_rule.peak_factor
        else:
            total_price = duration_hours * 50000.0

        validated_data['total_price'] = total_price
        validated_data['final_price'] = total_price
        validated_data['status'] = 'PENDING'

        # فیلدهای parking_id و vehicle_id دیگر لازم نیستند
        validated_data.pop('parking_id', None)
        validated_data.pop('vehicle_id', None)

        return super().create(validated_data)

class UserActiveReservationSerializer(serializers.ModelSerializer):
    parking_name = serializers.ReadOnlyField(source='slot.parking.parking_name')
    parking_address = serializers.ReadOnlyField(source='slot.parking.address')
    slot_number = serializers.ReadOnlyField(source='slot.slot_number')
    zone_name = serializers.ReadOnlyField(source='slot.zone_name')
    vehicle_plate = serializers.ReadOnlyField(source='vehicle.plate_number')

    class Meta:
        model = Reservation
        fields = [
            'reservation_id',
            'parking_name',
            'parking_address',
            'slot_number',
            'zone_name',
            'vehicle_plate',
            'start_time',
            'end_time',
            'status',
            'final_price',
        ]

class UserReservationHistorySerializer(serializers.ModelSerializer):
    parking_name = serializers.ReadOnlyField(source='slot.parking.parking_name')
    parking_address = serializers.ReadOnlyField(source='slot.parking.address')
    slot_number = serializers.ReadOnlyField(source='slot.slot_number')
    zone_name = serializers.ReadOnlyField(source='slot.zone_name')
    vehicle_plate = serializers.ReadOnlyField(source='vehicle.plate_number')
    vehicle_brand = serializers.ReadOnlyField(source='vehicle.brand')
    vehicle_type = serializers.ReadOnlyField(source='vehicle.vehicle_type')

    class Meta:
        model = Reservation
        fields = [
            'reservation_id',
            'parking_name',
            'parking_address',
            'slot_number',
            'zone_name',
            'vehicle_plate',
            'vehicle_brand',
            'vehicle_type',
            'start_time',
            'end_time',
            'status',
            'final_price',
        ]


# ======================================================
# SERIALIZERS 
# ======================================================
class NearbyParkingSerializer(serializers.ModelSerializer):
    distance_km = serializers.FloatField(read_only=True)

    class Meta:
        model = Parking
        fields = [
            'parking_id', 'parking_name', 'address',
            'latitude', 'longitude', 'total_capacity',
            'is_open', 'distance_km',
        ]


# ======================================================
# VEHICLE ENTRY SERIALIZER
# ======================================================
class VehicleEntrySerializer(serializers.Serializer):
    plate_number = serializers.CharField(
        max_length=20,
        help_text='License plate number of the vehicle',
    )

    def validate_plate_number(self, value):
        """Validate that the vehicle exists in the system."""
        normalized = value.strip().upper()
        if not Vehicle.objects.filter(plate_number=normalized).exists():
            raise serializers.ValidationError(
                "No vehicle with this plate number is registered in the system."
            )
        return normalized


# ======================================================
# VEHICLE EXIT SERIALIZER
# ======================================================
class VehicleExitSerializer(serializers.Serializer):
    plate_number = serializers.CharField(
        max_length=20,
        help_text='License plate number of the vehicle',
    )

    def validate_plate_number(self, value):
        """Normalize plate number."""
        return value.strip().upper()


# ======================================================
# TRAFFIC HISTORY SERIALIZER
# ======================================================
class TrafficHistorySerializer(serializers.ModelSerializer):
    plate_number = serializers.CharField(
        source='vehicle.plate_number', read_only=True
    )
    entry_operator_username = serializers.CharField(
        source='entry_operator.username', read_only=True
    )
    exit_operator_username = serializers.CharField(
        source='exit_operator.username', read_only=True, default=None
    )
    duration_seconds = serializers.SerializerMethodField()
    duration_display = serializers.SerializerMethodField()

    class Meta:
        model = TrafficRecord
        fields = [
            'record_id',
            'plate_number',
            'entry_time',
            'exit_time',
            'status',
            'entry_operator_username',
            'exit_operator_username',
            'duration_seconds',
            'duration_display',
            'created_at',
        ]

    def get_duration_seconds(self, obj):
        """Return duration in seconds if vehicle has exited."""
        if obj.exit_time and obj.entry_time:
            delta = obj.exit_time - obj.entry_time
            return int(delta.total_seconds())
        return None

    def get_duration_display(self, obj):
        """Return human-readable duration string."""
        if obj.exit_time and obj.entry_time:
            delta = obj.exit_time - obj.entry_time
            total_seconds = int(delta.total_seconds())
            hours, remainder = divmod(total_seconds, 3600)
            minutes, seconds = divmod(remainder, 60)
            return f"{hours}h {minutes}m {seconds}s"
        return None