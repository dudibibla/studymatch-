from __future__ import annotations

import csv
from itertools import combinations
from pathlib import Path

from django.contrib.auth import get_user_model

from matching.models import MatchRequest
from ml.constants import FEATURE_COLUMNS, LABEL_COLUMN, DATA_DIR, DEFAULT_DATASET_FILENAME
from ml.feature_builder import build_pair_features
from ml.labels import build_label_for_pair

User = get_user_model()


def build_training_rows():
    rows = []
    seen_pairs = set()

    users = list(User.objects.all())

    # כל הזוגות האפשריים בין המשתמשים
    for user_a, user_b in combinations(users, 2):
        pair_key = tuple(sorted([user_a.id, user_b.id]))
        if pair_key in seen_pairs:
            continue
        seen_pairs.add(pair_key)

        try:
            # דלג אם לאחד המשתמשים אין פרופיל
            _ = user_a.student_profile
            _ = user_b.student_profile
        except Exception:
            continue

        try:
            features = build_pair_features(user_a, user_b)
        except Exception:
            continue

        label = build_label_for_pair(user_a, user_b)

        row = {
            "user_a_id": user_a.id,
            "user_b_id": user_b.id,
            **features,
            LABEL_COLUMN: label,
        }
        rows.append(row)

    return rows


def export_dataset_to_csv(path: str | None = None) -> Path:
    rows = build_training_rows()

    if path is None:
        out_path = DATA_DIR / DEFAULT_DATASET_FILENAME
    else:
        out_path = Path(path)

    fieldnames = ["user_a_id", "user_b_id", *FEATURE_COLUMNS, LABEL_COLUMN]

    with out_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    return out_path