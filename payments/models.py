from django.db import models
from django.conf import settings

class Payment(models.Model):
    PAYMENT_STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('COMPLETED', 'Completed'),
        ('FAILED', 'Failed'),
        ('REFUNDED', 'Refunded'),
    ]

    PAYMENT_METHOD_CHOICES = [
        ('WALLET', 'Wallet'),
        ('ONLINE_GATEWAY', 'Online Gateway'),
        ('CASH', 'Cash'),
    ]

    payment_id = models.AutoField(primary_key=True)
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.RESTRICT,
        db_column='customer_id',
        related_name='payments'
    )
    reservation = models.ForeignKey(
        'parking.Reservation',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='reservation_id',
        related_name='payments'
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='PENDING')
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES)
    transaction_reference = models.CharField(max_length=100, null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'payments'
        indexes = [
            models.Index(fields=['customer'], name='idx_customer_payments'),
            models.Index(fields=['payment_status'], name='idx_payment_status'),
        ]