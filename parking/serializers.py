from rest_framework import serializers
from django.utils import timezone
from .models import Parking, Slot, PricingRule, Reservation, Vehicle
from math import ceil

# ======================================================
# SERIALIZERS 
# ======================================================
class ParkingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Parking
        fields = [
            'parking_id', 
            'parking_name', 
            'address', 
            'total_capacity', 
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
        fields = ['slot_id', 'parking', 'parking_name', 'slot_number', 'zone_name', 'status', 'slot_type']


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
        اعتبارسنجی کلی بازه زمانی و بررسی عدم تداخل رزرو جایگاه
        """
        start_time = attrs.get('start_time')
        end_time = attrs.get('end_time')
        slot = attrs.get('slot')

        if start_time >= end_time:
            raise serializers.ValidationError({
                "end_time": "زمان پایان رزرو باید بعد از زمان شروع باشد."
            })

        if start_time < timezone.now():
            raise serializers.ValidationError({
                "start_time": "نمی‌توانید برای زمان گذشته رزرو ثبت کنید."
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
                "slot": "این جایگاه پارک در بازه زمانی انتخاب شده، قبلاً رزرو شده است."
            })

        return attrs

    def create(self, validated_data):
        """
        محاسبه اتوماتیک قیمت بر اساس قوانین قیمت‌گذاری (PricingRule) پارکینگ مربوطه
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