from django.db import models
from django.contrib.auth.models import User


class StudentProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="student_profile")

    gender = models.CharField(max_length=32, blank=True, null=True)
    institution = models.CharField(max_length=128)
    degree_type = models.CharField(max_length=64)
    department = models.CharField(max_length=128)
    year_of_study = models.CharField(max_length=16)
    phone_number = models.CharField(max_length=32, blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, default="")

    avatar = models.ImageField(upload_to="avatars/original/", blank=True, null=True)
    avatar_illustrated = models.ImageField(upload_to="avatars/illustrated/", blank=True, null=True)

    cognitive_style = models.FloatField(blank=True, null=True)
    communication_style = models.FloatField(blank=True, null=True)
    social_style = models.FloatField(blank=True, null=True)
    motivation_style = models.FloatField(blank=True, null=True)

    def __str__(self):
        return f"Profile of {self.user.username}"


class StudentAnswer(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="student_answers")
    question_code = models.CharField(max_length=16)
    value = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "question_code"],
                name="uq_user_question"
            )
        ]

    def __str__(self):
        return f"{self.user.username} - {self.question_code}: {self.value}"


class DismissedSuggestion(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="dismissed_suggestions")
    dismissed_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="dismissed_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "dismissed_user"],
                name="uq_dismissed_suggestion"
            )
        ]