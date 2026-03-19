from django.db import models
from django.contrib.auth.models import User
from matching.models import MatchSession


class SessionFeedback(models.Model):
    session = models.ForeignKey(
        MatchSession,
        on_delete=models.CASCADE,
        related_name="feedbacks"
    )

    from_user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="given_feedbacks"
    )

    to_user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="received_feedbacks"
    )

    rating = models.IntegerField()
    tags = models.CharField(max_length=200, blank=True)
    comment = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["session", "from_user"],
                name="uq_feedback_session_from_user"
            )
        ]

    def __str__(self):
        return f"Feedback {self.from_user} -> {self.to_user} ({self.rating})"