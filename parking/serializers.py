from rest_framework import serializers
from django.utils import timezone
from .models import Parking, Slot, PricingRule, Reservation, TrafficRecord
from vehicles.models import Vehicle
from math import ceil

# ======================================================
# SERIALIZERS 
# ======================================================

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

    class Meta:
        model = Slot
        fields = ['slot_id', 'parking', 'parking_name', 'slot_number', 'status', 'slot_type']

class SlotUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer برای آپدیت جزئی اسلات.
    فقط فیلدهای قابل تغییر را نگه می‌داریم.
    """
    class Meta:
        model = Slot
        fields = ['status', 'slot_type', 'width']
        extra_kwargs = {
            'status': {'required': False},
            'slot_type': {'required': False},
            'width': {'required': False},
        }

# ======================================================
# SERIALIZER 
# ======================================================
class ReservationSerializer(serializers.ModelSerializer):
    slot_number = serializers.ReadOnlyField(source='slot.slot_number')
    parking_name = serializers.ReadOnlyField(source='slot.parking.parking_name')

    class Meta:
        model = Reservation
        fields = [
            'reservation_id', 'customer', 'vehicle', 'slot', 
            'slot_number', 'parking_name',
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
    slot = serializers.IntegerField(source='slot.slot_number', read_only=True)
    parking_name = serializers.ReadOnlyField(source='slot.parking.parking_name')

    class Meta:
        model = Reservation
        fields = [
            'reservation_id',
            'parking_id',      # فقط برای ورودی
            'vehicle_id',      # فقط برای ورودی
            'vehicle',         # پر می‌شود ولی برای فرانت read_only می‌ماند
            'slot',            # پر می‌شود ولی برای فرانت read_only می‌ماند
            'parking_name',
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

class UserUpdateReservationSerializer(serializers.ModelSerializer):
    """
    ویرایش رزرو:
    - start_time و end_time (اختیاری)
    - status (اختیاری)
    - slot, vehicle, customer را تغییر نمی‌دهیم.
    """

    class Meta:
        model = Reservation
        fields = [
            'reservation_id',
            'start_time',
            'end_time',
            'status',
            'total_price',
            'discount_amount',
            'final_price',
        ]
        # دیگر status را read_only نمی‌گذاریم
        read_only_fields = [
            'reservation_id',
            'total_price',
            'discount_amount',
            'final_price',
        ]

    def validate(self, attrs):
        # --- اعتبارسنجی زمان‌ها (در صورت وجود) ---
        start_time = attrs.get('start_time') or self.instance.start_time
        end_time = attrs.get('end_time') or self.instance.end_time

        if start_time >= end_time:
            raise serializers.ValidationError({
                "end_time": "End time must be after start time."
            })

        if start_time < timezone.now():
            raise serializers.ValidationError({
                "start_time": "Cannot move reservation to the past."
            })

        # --- چک همپوشانی روی همان slot در صورت تغییر بازه ---
        slot = self.instance.slot
        overlapping_reservations = Reservation.objects.filter(
            slot=slot,
            status__in=['PENDING', 'CONFIRMED', 'ACTIVE'],
            start_time__lt=end_time,
            end_time__gt=start_time
        ).exclude(pk=self.instance.pk)

        if overlapping_reservations.exists():
            raise serializers.ValidationError({
                "slot": "This parking slot is already reserved for the selected time range."
            })

        # --- اعتبارسنجی status (در صورت وجود) ---
        new_status = attrs.get('status')
        if new_status is not None:
            allowed_statuses = ['PENDING', 'CONFIRMED', 'ACTIVE', 'COMPLETED', 'CANCELLED']
            if new_status not in allowed_statuses:
                raise serializers.ValidationError({
                    "status": f"Invalid status. Allowed: {', '.join(allowed_statuses)}"
                })

            # این‌جا می‌توانی قوانین انتقال وضعیت را اعمال کنی
            current_status = self.instance.status

            # مثال: از COMPLETED یا CANCELLED دیگر نمی‌توان به ACTIVE رفت
            if current_status in ['COMPLETED', 'CANCELLED'] and new_status in ['ACTIVE', 'CONFIRMED', 'PENDING']:
                raise serializers.ValidationError({
                    "status": "Cannot change status of a completed/cancelled reservation back to active."
                })

        return attrs

    def update(self, instance, validated_data):
        """
        هم زمان را آپدیت می‌کنیم (در صورت وجود) هم status را (در صورت وجود).
        قیمت برای بازه جدید دوباره محاسبه می‌شود.
        """
        start_time = validated_data.get('start_time', instance.start_time)
        end_time = validated_data.get('end_time', instance.end_time)
        new_status = validated_data.get('status', instance.status)

        # محاسبه قیمت
        duration = end_time - start_time
        duration_hours = max(1, ceil(duration.total_seconds() / 3600.0))

        slot = instance.slot
        pricing_rule = PricingRule.objects.filter(
            parking=slot.parking,
            is_active=True
        ).first()

        if pricing_rule:
            base_price = pricing_rule.price_per_hour * duration_hours
            total_price = base_price * pricing_rule.peak_factor
        else:
            total_price = duration_hours * 50000.0

        instance.start_time = start_time
        instance.end_time = end_time
        instance.status = new_status
        instance.total_price = total_price
        instance.final_price = total_price
        # اگر discount logic خاص داری، این‌جا اعمال کن

        instance.save(update_fields=['start_time', 'end_time', 'status', 'total_price', 'final_price'])
        return instance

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