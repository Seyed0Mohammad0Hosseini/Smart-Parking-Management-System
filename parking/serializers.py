from rest_framework import serializers
from django.utils import timezone
from .models import Parking, Slot, PricingRule, Reservation, TrafficRecord
from vehicles.models import Vehicle
from math import ceil

# ======================================================
# SERIALIZERS 
# ======================================================
class ParkingSerializer(serializers.ModelSerializer):
    pricing = serializers.SerializerMethodField()
    pricing_amount = serializers.DecimalField(max_digits=10, decimal_places=2, write_only=True, required=False)
    occupied_capacity = serializers.SerializerMethodField()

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
            'phone_number',
            'image',
            'pricing',
            'pricing_amount',
            'occupied_capacity',
            'created_at', 
            'updated_at'
        ]
        read_only_fields = ['parking_id', 'created_at', 'updated_at', 'pricing', 'occupied_capacity']



    def get_pricing(self, obj):
        rule = obj.pricing_rules.filter(is_active=True).first()
        return float(rule.price_per_hour) if rule else 0

    def get_occupied_capacity(self, obj):
        # Count slots that are OCCUPIED
        return obj.slots.filter(status='OCCUPIED').count()

    def create(self, validated_data):
        pricing_amount = validated_data.pop('pricing_amount', None)
        parking = super().create(validated_data)
        if pricing_amount is not None:
            import datetime
            PricingRule.objects.create(
                parking=parking,
                price_per_hour=pricing_amount,
                hour_start=datetime.time(0, 0),
                hour_end=datetime.time(23, 59),
                is_active=True
            )
        
        # Auto-create slots
        from .models import Slot
        if parking.total_capacity > 0:
            slots_to_create = []
            for i in range(parking.total_capacity):
                slots_to_create.append(
                    Slot(
                        parking=parking,
                        slot_number=f"S{i+1}",
                        status="AVAILABLE"
                    )
                )
            Slot.objects.bulk_create(slots_to_create)

        return parking

    def update(self, instance, validated_data):
        pricing_amount = validated_data.pop('pricing_amount', None)
        parking = super().update(instance, validated_data)
        if pricing_amount is not None:
            active_rule = parking.pricing_rules.filter(is_active=True).first()
            if not active_rule or active_rule.price_per_hour != pricing_amount:
                if active_rule:
                    active_rule.is_active = False
                    active_rule.save()
                import datetime
                PricingRule.objects.create(
                    parking=parking,
                    price_per_hour=pricing_amount,
                    hour_start=datetime.time(0, 0),
                    hour_end=datetime.time(23, 59),
                    is_active=True
                )
        
        # Check if capacity was increased and we need to add more slots
        from .models import Slot
        current_slots_count = parking.slots.count()
        if parking.total_capacity > current_slots_count:
            slots_to_create = []
            for i in range(current_slots_count, parking.total_capacity):
                slots_to_create.append(
                    Slot(
                        parking=parking,
                        slot_number=f"S{i+1}",
                        status="AVAILABLE"
                    )
                )
            if slots_to_create:
                Slot.objects.bulk_create(slots_to_create)
                
        return parking

class SlotSerializer(serializers.ModelSerializer):
    parking_name = serializers.ReadOnlyField(source='parking.parking_name')
    floor_name = serializers.ReadOnlyField(source='floor.floor_name')

    class Meta:
        model = Slot
        fields = ['slot_id', 'parking', 'parking_name', 'floor', 'floor_name', 'slot_number', 'status', 'slot_type']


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