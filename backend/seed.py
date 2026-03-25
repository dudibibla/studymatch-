from django.contrib.auth.models import User
from profiles.models import StudentProfile, StudentAnswer

USERS = [
    {
        "username": "user1",
        "email": "user1@test.com",
        "password": "123456",
        "gender": "male",
        "institution": "HUJI",
        "degree_type": "BSc",
        "department": "CS",
        "year_of_study": "1",
        "phone_number": "0500000001",
        "cognitive_style": 0.8,
        "communication_style": 0.7,
        "social_style": 0.6,
        "motivation_style": 0.9,
    },
    {
        "username": "user2",
        "email": "user2@test.com",
        "password": "123456",
        "gender": "male",
        "institution": "HUJI",
        "degree_type": "BSc",
        "department": "CS",
        "year_of_study": "1",
        "phone_number": "0500000002",
        "cognitive_style": 0.75,
        "communication_style": 0.65,
        "social_style": 0.55,
        "motivation_style": 0.85,
    },
    {
        "username": "user3",
        "email": "user3@test.com",
        "password": "123456",
        "gender": "male",
        "institution": "HUJI",
        "degree_type": "BSc",
        "department": "Math",
        "year_of_study": "2",
        "phone_number": "0500000003",
        "cognitive_style": 0.4,
        "communication_style": 0.8,
        "social_style": 0.7,
        "motivation_style": 0.6,
    },
    {
        "username": "user4",
        "email": "user4@test.com",
        "password": "123456",
        "gender": "male",
        "institution": "TAU",
        "degree_type": "BSc",
        "department": "CS",
        "year_of_study": "2",
        "phone_number": "0500000004",
        "cognitive_style": 0.9,
        "communication_style": 0.4,
        "social_style": 0.3,
        "motivation_style": 0.95,
    },
    {
        "username": "user5",
        "email": "user5@test.com",
        "password": "123456",
        "gender": "male",
        "institution": "HUJI",
        "degree_type": "BSc",
        "department": "CS",
        "year_of_study": "3",
        "phone_number": "0500000005",
        "cognitive_style": 0.7,
        "communication_style": 0.7,
        "social_style": 0.7,
        "motivation_style": 0.7,
    },
]

ANSWERS_TEMPLATE = [
    ("COG_1", 4), ("COG_2", 5), ("COG_3", 4),
    ("COMM_1", 4), ("COMM_2", 3), ("COMM_3", 4),
    ("SOC_1", 3), ("SOC_2", 4), ("SOC_3", 3),
    ("MOT_1", 5), ("MOT_2", 4), ("MOT_3", 5),
]

for data in USERS:
    user, created = User.objects.get_or_create(
        email=data["email"],
        defaults={
            "username": data["username"],
            "email": data["email"],
        },
    )

    user.username = data["username"]
    user.email = data["email"]
    user.set_password(data["password"])
    user.save()

    StudentProfile.objects.update_or_create(
        user=user,
        defaults={
            "gender": data["gender"],
            "institution": data["institution"],
            "degree_type": data["degree_type"],
            "department": data["department"],
            "year_of_study": data["year_of_study"],
            "phone_number": data["phone_number"],
            "cognitive_style": data["cognitive_style"],
            "communication_style": data["communication_style"],
            "social_style": data["social_style"],
            "motivation_style": data["motivation_style"],
        },
    )

    for code, value in ANSWERS_TEMPLATE:
        StudentAnswer.objects.update_or_create(
            user=user,
            question_code=code,
            defaults={"value": value},
        )

print("Seed done")