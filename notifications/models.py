from django.db import models
from django.conf import settings

class Notification(models.Model):
    NOTIFICATION_TYPE_CHOICES = [
        ('REMINDER', 'Reminder'),
        ('ALERT', 'Alert'),
        ('PROMOTION', 'Promotion'),
        ('BILLING', 'Billing'),
    ]

    notification_id = models.AutoField(primary_key=True)
    title = models.CharField(max_length=100)
    message = models.TextField()
    notification_type = models.CharField(max_length=30, choices=NOTIFICATION_TYPE_CHOICES, null=True, blank=True)
    icon_url = models.CharField(max_length=255, null=True, blank=True)
    is_system = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications'


class UserNotification(models.Model):
    user_notification_id = models.AutoField(primary_key=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        db_column='user_id',
        related_name='user_notifications'
    )
    notification = models.ForeignKey(
        Notification,
        on_delete=models.CASCADE,
        db_column='notification_id',
        related_name='sent_users'
    )
    reservation = models.ForeignKey(
        'parking.Reservation',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column='reservation_id',
        related_name='notifications'
    )
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'user_notification'