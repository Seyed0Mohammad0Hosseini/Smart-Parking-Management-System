from rest_framework import serializers
from .models import Vehicle

class VehicleSerializer(serializers.ModelSerializer):
    customer_username = serializers.ReadOnlyField(source='customer.username')

    class Meta:
        model = Vehicle
        fields = [
            'vehicle_id', 'customer', 'customer_username', 
            'plate_number', 'vehicle_type', 'color', 'brand', 'is_default'
        ]
        extra_kwargs = {
            'customer': {'write_only': True}
        }

    def validate_plate_number(self, value):
        """
        Ensure plate number is unique across vehicles.
        Ignore the current instance when updating.
        """
        qs = Vehicle.objects.filter(plate_number=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This plate number is already registered.")
        return value
