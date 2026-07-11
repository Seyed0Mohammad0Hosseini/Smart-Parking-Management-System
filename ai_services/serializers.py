from django.utils import timezone
from rest_framework import serializers


class PlateRecognitionRequestSerializer(serializers.Serializer):
    image = serializers.FileField()

    def validate_image(self, image):
        allowed_types = {"image/jpeg", "image/png", "image/webp"}
        content_type = getattr(image, "content_type", "")
        if content_type not in allowed_types:
            raise serializers.ValidationError("فرمت تصویر باید JPG، PNG یا WEBP باشد.")
        if image.size > 10 * 1024 * 1024:
            raise serializers.ValidationError("حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد.")
        return image


class CongestionPredictionRequestSerializer(serializers.Serializer):
    parking_id = serializers.IntegerField(required=False, min_value=1)
    when = serializers.DateTimeField(required=False, default=timezone.now)
    hours = serializers.IntegerField(required=False, default=4, min_value=1, max_value=24)
    interval_minutes = serializers.IntegerField(
        required=False,
        default=60,
        min_value=15,
        max_value=180,
    )
