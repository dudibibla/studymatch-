from __future__ import annotations

import joblib
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
from sklearn.model_selection import train_test_split

from ml.constants import FEATURE_COLUMNS, LABEL_COLUMN, MODELS_DIR, DEFAULT_MODEL_FILENAME
from ml.model_registry import save_model_metadata


def train_logistic_regression(csv_path: str):
    df = pd.read_csv(csv_path)

    if df.empty:
        raise ValueError("Dataset is empty")

    X = df[FEATURE_COLUMNS]
    y = df[LABEL_COLUMN]

    if y.nunique() < 2:
        raise ValueError("Need at least two label classes to train")

    class_counts = y.value_counts()
    min_class_size = int(class_counts.min())

    use_stratify = min_class_size >= 2
    stratify_arg = y if use_stratify else None

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=stratify_arg,
    )

    model = LogisticRegression(max_iter=1000)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)

    metrics = {
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "precision": float(precision_score(y_test, y_pred, zero_division=0)),
        "recall": float(recall_score(y_test, y_pred, zero_division=0)),
        "f1": float(f1_score(y_test, y_pred, zero_division=0)),
        "used_stratify": use_stratify,
        "class_counts": class_counts.to_dict(),
    }

    model_path = MODELS_DIR / DEFAULT_MODEL_FILENAME
    joblib.dump(model, model_path)

    save_model_metadata({
        "model_type": "LogisticRegression",
        "model_path": str(model_path),
        "feature_columns": FEATURE_COLUMNS,
        "metrics": metrics,
        "rows": int(len(df)),
    })

    return model, metrics, model_path