from __future__ import annotations

import pandas as pd
from sklearn.metrics import classification_report, confusion_matrix

from ml.constants import FEATURE_COLUMNS, LABEL_COLUMN


def evaluate_model(model, csv_path: str):
    df = pd.read_csv(csv_path)

    X = df[FEATURE_COLUMNS]
    y = df[LABEL_COLUMN]

    y_pred = model.predict(X)

    return {
        "classification_report": classification_report(y, y_pred, output_dict=True, zero_division=0),
        "confusion_matrix": confusion_matrix(y, y_pred).tolist(),
    }