from rest_framework import serializers
from .models import Notification, UserNotification

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'

class UserNotificationSerializer(serializers.ModelSerializer):
    notification_details = NotificationSerializer(source='notification', read_only=True)

    class Meta:
        model = UserNotification
        fields = ['user_notification_id', 'user', 'notification', 'notification_details', 'is_read', 'sent_at']
        read_only_fields = ['is_read', 'sent_at']