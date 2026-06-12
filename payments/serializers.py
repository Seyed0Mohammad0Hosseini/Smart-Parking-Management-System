from rest_framework import serializers
from .models import Payment

class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ['payment_id', 'customer', 'reservation', 'amount', 'payment_status', 'payment_method', 'transaction_reference']
        read_only_fields = ['payment_status', 'transaction_reference']