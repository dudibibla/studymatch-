"""
Usage (from backend/):
    python manage.py seed_demo_users
    python manage.py seed_demo_users --clear   # delete all seeded users first
"""
import random
from pathlib import Path

import pandas as pd
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand

from matching.models import MatchRequest, MatchSession
from profiles.models import StudentProfile

INSTITUTIONS = [
    "אוניברסיטת תל אביב",
    "אוניברסיטת בר-אילן",
    "הטכניון — מכון טכנולוגי לישראל",
    "האוניברסיטה העברית בירושלים",
    "אוניברסיטת חיפה",
    "אוניברסיטת בן-גוריון בנגב",
]

DEPARTMENTS = [
    "מדעי המחשב",
    "הנדסת תוכנה",
    "ניהול עסקים",
    "משפטים",
    "פסיכולוגיה",
    "כלכלה",
    "ביולוגיה",
    "מתמטיקה ופיזיקה",
]

CITIES = [
    "תל אביב", "ירושלים", "חיפה", "באר שבע",
    "רמת גן", "פתח תקווה", "הרצליה", "ראשון לציון",
]

YEARS   = ["1", "2", "3", "4"]
DEGREES = ["תואר ראשון", "תואר שני"]
GENDERS = ["male", "female"]

EMAIL_DOMAINS = [
    "gmail.com", "yahoo.com", "walla.co.il",
    "hotmail.com", "outlook.com", "bezeqint.net",
]

ARCHETYPES = [
    {"name": "analytical",    "cognitive": (4.2, 0.4), "communication": (2.5, 0.4), "social": (2.3, 0.4), "motivation": (4.0, 0.4)},
    {"name": "collaborative", "cognitive": (2.8, 0.4), "communication": (4.3, 0.4), "social": (4.4, 0.4), "motivation": (3.5, 0.4)},
    {"name": "structured",    "cognitive": (3.8, 0.4), "communication": (3.5, 0.4), "social": (2.8, 0.4), "motivation": (4.5, 0.4)},
    {"name": "creative",      "cognitive": (3.2, 0.4), "communication": (4.0, 0.4), "social": (3.8, 0.4), "motivation": (2.8, 0.4)},
    {"name": "independent",   "cognitive": (4.5, 0.4), "communication": (2.2, 0.4), "social": (1.9, 0.4), "motivation": (3.8, 0.4)},
]

COURSES = [
    "אלגוריתמים", "בסיסי נתונים", "מבנה נתונים",
    "תכנות מונחה עצמים", "סטטיסטיקה", "אלגברה לינארית",
    "מערכות הפעלה", "למידת מכונה", "רשתות מחשבים",
]

TOPICS = [
    "הכנה לבחינה", "פרויקט קורס", "שיעורי בית",
    "חזרה על חומר", "הסבר תרגיל", "עבודה משותפת",
]

CSV_PATH = (
    Path(__file__).resolve().parents[3] / "ml" / "data" / "training_dataset.csv"
)

_SEED_MARKER = "_seed"

_HEB_MAP = {
    'א': 'a',  'ב': 'b',  'ג': 'g',  'ד': 'd',  'ה': 'h',  'ו': 'v',
    'ז': 'z',  'ח': 'ch', 'ט': 't',  'י': 'y',  'כ': 'k',  'ל': 'l',
    'מ': 'm',  'נ': 'n',  'ס': 's',  'ע': 'a',  'פ': 'p',  'צ': 'tz',
    'ק': 'k',  'ר': 'r',  'ש': 'sh', 'ת': 't',
    'ך': 'k',  'ם': 'm',  'ן': 'n',  'ף': 'p',  'ץ': 'tz',
}


def _to_latin(name: str) -> str:
    out = ''
    for c in name:
        if c == ' ':
            out += '.'
        elif c in _HEB_MAP:
            out += _HEB_MAP[c]
        elif c.isascii() and c.isalpha():
            out += c.lower()
    return out or 'user'


def _phone(rng: random.Random) -> str:
    prefix = rng.choice(["050", "052", "054", "055", "058"])
    number = ''.join(str(rng.randint(0, 9)) for _ in range(7))
    return f"{prefix}-{number}"


class Command(BaseCommand):
    help = "Seed users from training_dataset.csv into the database"

    def add_arguments(self, parser):
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Delete all previously seeded users before seeding",
        )

    def handle(self, *args, **options):
        if options["clear"]:
            deleted, _ = User.objects.filter(last_name=_SEED_MARKER).delete()
            self.stdout.write(self.style.WARNING(f"Deleted {deleted} seeded records."))

        if not CSV_PATH.exists():
            self.stderr.write(f"CSV not found: {CSV_PATH}")
            return

        df = pd.read_csv(CSV_PATH)
        all_names = set(df["user_a_name"].tolist() + df["user_b_name"].tolist())

        user_map: dict[str, User] = {}
        created_count = 0

        for name in all_names:
            rng = random.Random(sum(ord(c) for c in name))

            latin     = _to_latin(name)
            suffix    = rng.randint(10, 99)
            username  = f"{latin}{suffix}"
            email     = f"{username}@{rng.choice(EMAIL_DOMAINS)}"

            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email":      email,
                    "first_name": name[:30],
                    "last_name":  _SEED_MARKER,
                },
            )
            if created:
                user.set_password("Study1234!")
                user.save()
                created_count += 1

            archetype = ARCHETYPES[sum(ord(c) for c in name) % len(ARCHETYPES)]

            def _style(center, spread):
                return round(min(4.9, max(1.1, rng.gauss(center, spread))), 2)

            StudentProfile.objects.get_or_create(
                user=user,
                defaults={
                    "institution":         rng.choice(INSTITUTIONS),
                    "department":          rng.choice(DEPARTMENTS),
                    "year_of_study":       rng.choice(YEARS),
                    "city":                rng.choice(CITIES),
                    "degree_type":         rng.choice(DEGREES),
                    "gender":              rng.choice(GENDERS),
                    "phone_number":        _phone(rng),
                    "cognitive_style":     _style(*archetype["cognitive"]),
                    "communication_style": _style(*archetype["communication"]),
                    "social_style":        _style(*archetype["social"]),
                    "motivation_style":    _style(*archetype["motivation"]),
                },
            )
            user_map[name] = user

        self.stdout.write(f"Users: {created_count} created  ({len(user_map)} total)")

        req_created = session_created = 0

        for _, row in df.iterrows():
            name_a, name_b = row["user_a_name"], row["user_b_name"]
            label  = int(row["label"])
            user_a = user_map.get(name_a)
            user_b = user_map.get(name_b)
            if not user_a or not user_b or user_a == user_b:
                continue

            rng = random.Random(sum(ord(c) for c in name_a + name_b))

            status = "accepted" if label == 1 else rng.choice(["declined", "canceled", "pending"])

            try:
                req, req_new = MatchRequest.objects.get_or_create(
                    requester=user_a,
                    target=user_b,
                    defaults={
                        "course":  rng.choice(COURSES),
                        "topic":   rng.choice(TOPICS),
                        "status":  status,
                    },
                )
                if req_new:
                    req_created += 1

                if status == "accepted":
                    sess_status = rng.choice(["open", "confirmed", "closed", "closed"])
                    _, sess_new = MatchSession.objects.get_or_create(
                        match_request=req,
                        defaults={"status": sess_status},
                    )
                    if sess_new:
                        session_created += 1

            except Exception:
                pass

        self.stdout.write(
            f"Requests: {req_created} created  |  Sessions: {session_created} created"
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"\nDone! {len(user_map)} users in DB. Password for all: Study1234!"
            )
        )
