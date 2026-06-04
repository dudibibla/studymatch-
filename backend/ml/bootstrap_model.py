"""
Generates a synthetic training dataset and trains the matching model.
Run from the backend/ directory — no Django context needed.

Label logic (trait-dominant):
  label=1  →  low trait diffs (0.0-1.2),  location random
  label=0  →  high trait diffs (2.5-4.0), location random
"""
from __future__ import annotations

import random
from pathlib import Path

import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
import joblib

BASE       = Path(__file__).resolve().parent
DATA_DIR   = BASE / "data"
MODELS_DIR = BASE / "models"
DATA_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)

NAMES = [
    "דוד","יוסי","אורי","גיא","אביב","ליאור","עמית","יואב","נדב","שחר",
    "תמר","נועה","מיכל","שרה","רחל","גל","מרים","מיה","טל","לירון",
    "Ron","Emma","Alex","Tom","Anna","Ben","James","Lisa","Michael","David",
    "Jake","Sophie","Chris","Mia","Kate","Maya","Lior","Hana","Dana","Tali",
    "יהונתן","נתן","הילה","ענבל","שירה","נועם","עידן","כרמל","ים","רוני",
]

SEED = 42
random.seed(SEED)

FEATURE_COLUMNS = [
    "same_institution", "same_city", "same_department", "same_year",
    "diff_cognitive", "diff_communication", "diff_social", "diff_motivation",
    "current_score",
]


def _calc_score(si, sc, sd, sy, dc, dco, ds, dm) -> float:
    """70% traits similarity + 30% location overlap."""
    traits_sim = max(0.0, 1.0 - (dc + dco + ds + dm) / 16.0)
    return round(traits_sim * 0.7 + (si + sc + sd + sy) / 4 * 0.3, 3)


def _make_row(label: int, noisy: bool = False) -> list:
    si  = random.choice([0, 1])
    sc  = random.choice([0.0, 0.5, 1.0])
    sd  = random.choice([0, 1])
    sy  = random.choice([0, 1])

    if label == 1 and not noisy:
        dc  = round(random.uniform(0.0, 1.2), 2)
        dco = round(random.uniform(0.0, 1.2), 2)
        ds  = round(random.uniform(0.0, 1.2), 2)
        dm  = round(random.uniform(0.0, 1.2), 2)
    elif label == 1 and noisy:
        dc  = round(random.uniform(1.2, 2.2), 2)
        dco = round(random.uniform(1.2, 2.2), 2)
        ds  = round(random.uniform(1.0, 2.0), 2)
        dm  = round(random.uniform(1.0, 2.0), 2)
    elif label == 0 and not noisy:
        dc  = round(random.uniform(2.5, 4.0), 2)
        dco = round(random.uniform(2.5, 4.0), 2)
        ds  = round(random.uniform(2.5, 4.0), 2)
        dm  = round(random.uniform(2.5, 4.0), 2)
    else:
        dc  = round(random.uniform(1.8, 2.8), 2)
        dco = round(random.uniform(1.8, 2.8), 2)
        ds  = round(random.uniform(1.8, 2.8), 2)
        dm  = round(random.uniform(1.8, 2.8), 2)

    return [si, sc, sd, sy, dc, dco, ds, dm, _calc_score(si, sc, sd, sy, dc, dco, ds, dm), label]


def generate_and_train():
    N_TOTAL = 200
    N_NOISY = int(N_TOTAL * 0.18)
    N_CLEAN = N_TOTAL - N_NOISY
    NC, NN  = N_CLEAN // 2, N_NOISY // 2

    rows = []
    for _ in range(NC): rows.append(random.sample(NAMES, 2) + _make_row(1, False))
    for _ in range(NN): rows.append(random.sample(NAMES, 2) + _make_row(1, True))
    for _ in range(NC): rows.append(random.sample(NAMES, 2) + _make_row(0, False))
    for _ in range(NN): rows.append(random.sample(NAMES, 2) + _make_row(0, True))
    random.shuffle(rows)

    columns = ["user_a_name", "user_b_name"] + FEATURE_COLUMNS + ["label"]
    df = pd.DataFrame(rows, columns=columns)
    csv_path = DATA_DIR / "training_dataset.csv"
    df.to_csv(csv_path, index=False, encoding="utf-8-sig")
    print(f"[bootstrap] Dataset: {len(df)} rows")

    X = df[FEATURE_COLUMNS]
    y = df["label"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=SEED, stratify=y
    )
    model = LogisticRegression(max_iter=1000, random_state=SEED)
    model.fit(X_train, y_train)

    model_path = MODELS_DIR / "matching_model.pkl"
    joblib.dump(model, model_path)
    acc = float((model.predict(X_test) == y_test).mean())
    print(f"[bootstrap] Model saved (accuracy={acc:.3f})")
    return model_path


if __name__ == "__main__":
    path = generate_and_train()
    print(f"[bootstrap] Done. Model at: {path}")
