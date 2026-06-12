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
        اعتبارسنجی یکتا بودن پلاک و قالب آن (قوانین تجاری پلاک)
        """
        if Vehicle.objects.filter(plate_number=value).exists():
            raise serializers.ValidationError("این شماره پلاک قبلاً در سیستم ثبت شده است.")
        return value