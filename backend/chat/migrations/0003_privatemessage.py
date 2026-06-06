# Generated for private messaging MVP

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("chat", "0002_remove_chatmessage_chat_chatme_topic_6d250d_idx_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="PrivateMessage",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("content", models.TextField()),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("is_read", models.BooleanField(default=False)),
                (
                    "receiver",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="private_messages_received",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "sender",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="private_messages_sent",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ["id"],
            },
        ),
        migrations.AddIndex(
            model_name="privatemessage",
            index=models.Index(fields=["sender", "receiver", "-created_at"], name="chat_privat_sender__936891_idx"),
        ),
        migrations.AddIndex(
            model_name="privatemessage",
            index=models.Index(fields=["receiver", "sender", "-created_at"], name="chat_privat_receive_3256b1_idx"),
        ),
        migrations.AddIndex(
            model_name="privatemessage",
            index=models.Index(fields=["receiver", "is_read", "-created_at"], name="chat_privat_receive_f8cd4b_idx"),
        ),
    ]
