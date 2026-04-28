from django.contrib.auth.models import User
from django.db import models


class UserPreferenceWeights(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="preference_weights",
    )

    w_traits = models.FloatField(default=1.0)
    w_institution = models.FloatField(default=1.0)
    w_department = models.FloatField(default=1.0)
    w_year = models.FloatField(default=1.0)
    w_city = models.FloatField(default=1.5)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Weights for {self.user.username}"

class MatchRequest(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("declined", "Declined"),
        ("canceled", "Canceled"),
    ]

    requester = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="sent_match_requests",
    )
    target = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="received_match_requests",
    )

    course = models.CharField(max_length=200, blank=True)
    topic = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["requester", "target"],
                name="uq_match_request_requester_target",
            )
        ]

    def __str__(self):
        return f"{self.requester} -> {self.target} ({self.status})"


class MatchSession(models.Model):
    STATUS_CHOICES = [
        ("open", "Open"),
        ("confirmed", "Confirmed"),
        ("closed", "Closed"),
    ]

    match_request = models.OneToOneField(
        MatchRequest,
        on_delete=models.CASCADE,
        related_name="session",
    )

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    proposed_time = models.DateTimeField(null=True, blank=True)
    proposed_place = models.CharField(max_length=200, blank=True, null=True)

    requester_confirmed = models.BooleanField(default=False)
    target_confirmed = models.BooleanField(default=False)

    confirmed_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    close_reason = models.CharField(max_length=200, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Session for request #{self.match_request_id}"
