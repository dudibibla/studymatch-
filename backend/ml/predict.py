import joblib
from pathlib import Path

from .feature_builder import build_pair_features
from .constants import FEATURE_COLUMNS

_MODEL = None


def _load_model():
    global _MODEL

    if _MODEL is not None:
        return _MODEL

    model_path = Path("ml/models/matching_model.pkl")

    if not model_path.exists():
        return None

    _MODEL = joblib.load(model_path)
    return _MODEL


def predict_match_probability(user_a, user_b) -> float:
    model = _load_model()
    if model is None:
        return 0.0

    features = build_pair_features(user_a, user_b)

    row = [features.get(col, 0.0) for col in FEATURE_COLUMNS]

    if hasattr(model, "predict_proba"):
        return float(model.predict_proba([row])[0][1])

    return float(model.predict([row])[0])