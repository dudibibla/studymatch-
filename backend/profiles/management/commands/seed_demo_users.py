"""
Usage (from backend/):
    python manage.py seed_demo_users
    python manage.py seed_demo_users --clear   # delete all demo users first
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

DEMO_TAG = "@demo.studymatch.com"


class Command(BaseCommand):
    help = "Seed demo users from training_dataset.csv into the database"

    def add_arguments(self, parser):
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Delete all existing demo users before seeding",
        )

    def handle(self, *args, **options):
        if options["clear"]:
            deleted, _ = User.objects.filter(email__endswith=DEMO_TAG).delete()
            self.stdout.write(self.style.WARNING(f"Deleted {deleted} demo records."))

        if not CSV_PATH.exists():
            self.stderr.write(f"CSV not found: {CSV_PATH}")
            return

        df = pd.read_csv(CSV_PATH)
        all_names = set(df["user_a_name"].tolist() + df["user_b_name"].tolist())

        # ── 1. Create users + profiles ────────────────────────────────────────
        user_map: dict[str, User] = {}
        created_count = 0

        for name in all_names:
            rng = random.Random(sum(ord(c) for c in name))
            username = f"demo_{name.replace(' ', '_')}"
            email    = f"{username}{DEMO_TAG}"

            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email":      email,
                    "first_name": name[:30],
                },
            )
            if created:
                user.set_password("Demo1234!")
                user.save()
                created_count += 1

            StudentProfile.objects.get_or_create(
                user=user,
                defaults={
                    "institution":       rng.choice(INSTITUTIONS),
                    "department":        rng.choice(DEPARTMENTS),
                    "year_of_study":     rng.choice(YEARS),
                    "city":              rng.choice(CITIES),
                    "degree_type":       rng.choice(DEGREES),
                    "cognitive_style":   round(rng.uniform(1.5, 4.8), 2),
                    "communication_style": round(rng.uniform(1.5, 4.8), 2),
                    "social_style":      round(rng.uniform(1.5, 4.8), 2),
                    "motivation_style":  round(rng.uniform(1.5, 4.8), 2),
                },
            )
            user_map[name] = user

        self.stdout.write(f"Users:  {created_count} created  ({len(user_map)} total in map)")

        # ── 2. Create match requests + sessions ───────────────────────────────
        req_created = session_created = 0

        for _, row in df.iterrows():
            name_a, name_b = row["user_a_name"], row["user_b_name"]
            label = int(row["label"])
            user_a = user_map.get(name_a)
            user_b = user_map.get(name_b)
            if not user_a or not user_b or user_a == user_b:
                continue

            rng = random.Random(sum(ord(c) for c in name_a + name_b))

            if label == 1:
                status = "accepted"
            else:
                status = rng.choice(["declined", "canceled", "pending"])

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
                f"\nDone! {len(user_map)} users in DB. Login with any demo username + password 'Demo1234!'"
            )
        )
