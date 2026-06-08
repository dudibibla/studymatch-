from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('profiles', '0005_dismissed_suggestion'),
    ]

    operations = [
        migrations.AddField(
            model_name='studentprofile',
            name='avatar',
            field=models.ImageField(blank=True, null=True, upload_to='avatars/original/'),
        ),
        migrations.AddField(
            model_name='studentprofile',
            name='avatar_illustrated',
            field=models.ImageField(blank=True, null=True, upload_to='avatars/illustrated/'),
        ),
    ]
