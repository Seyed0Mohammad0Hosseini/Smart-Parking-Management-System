from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Parking, Slot

@receiver(post_save, sender=Parking)
def create_parking_slots(sender, instance, created, **kwargs):
    if created:
        slots_to_create = []
        for i in range(1, instance.total_capacity + 1):
            slots_to_create.append(Slot(
                parking=instance,
                slot_number=i,
                status='AVAILABLE',
                slot_type='STANDARD'
            ))
        if slots_to_create:
            Slot.objects.bulk_create(slots_to_create)
