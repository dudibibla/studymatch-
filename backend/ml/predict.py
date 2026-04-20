from __future__ import annotations

import joblib
import pandas as pd

from ml.constants import FEATURE_COLUMNS
from ml.feature_builder import build_pair_features
from ml.model_registry import get_latest_model_metadata


def load_latest_model():
    metadata = get_latest_model_metadata()
    if not metadata:
        return None

    model_path = metadata.get("model_path")
    if not model_path:
        return None

    return joblib.load(model_path)


def predict_match_probability(user_a, user_b) -> float:
    model = load_latest_model()
    if model is None:
        return 0.0

    features = build_pair_features(user_a, user_b)
    X = pd.DataFrame([[features[col] for col in FEATURE_COLUMNS]], columns=FEATURE_COLUMNS)

    if hasattr(model, "predict_proba"):
        return float(model.predict_proba(X)[0][1])

    return float(model.predict(X)[0])