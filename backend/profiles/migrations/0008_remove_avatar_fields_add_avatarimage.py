import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('profiles', '0007_alter_dismissedsuggestion_id_alter_studentanswer_id_and_more'),
    ]

    operations = [
        migrations.RemoveField(
            model_name='studentprofile',
            name='avatar',
        ),
        migrations.RemoveField(
            model_name='studentprofile',
            name='avatar_illustrated',
        ),
        migrations.CreateModel(
            name='AvatarImage',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('content_type', models.CharField(default='image/jpeg', max_length=32)),
                ('original', models.BinaryField()),
                ('display', models.BinaryField()),
                ('illustrated', models.BinaryField(blank=True, null=True)),
                ('crop_x', models.FloatField(default=0)),
                ('crop_y', models.FloatField(default=0)),
                ('crop_w', models.FloatField(default=1)),
                ('crop_h', models.FloatField(default=1)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('profile', models.OneToOneField(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='avatar_image',
                    to='profiles.studentprofile',
                )),
            ],
        ),
    ]
