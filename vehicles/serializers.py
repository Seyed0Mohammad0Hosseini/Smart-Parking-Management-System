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
            'customer': {'write_only': True, 'required': False}
        }

    def validate_plate_number(self, value):
        """
        Validate uniqueness of plate number (skip current instance on update).
        """
        qs = Vehicle.objects.filter(plate_number=value, is_active=True)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This plate number is already registered in the system.")
        return value
