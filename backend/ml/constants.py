from pathlib import Path

ML_DIR = Path(__file__).resolve().parent
DATA_DIR = ML_DIR / "data"
MODELS_DIR = ML_DIR / "models"

DATA_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)

FEATURE_COLUMNS = [
    "same_institution",
    "same_city",
    "same_department",
    "same_year",
    "diff_cognitive",
    "diff_communication",
    "diff_social",
    "diff_motivation",
    "current_score",
]

LABEL_COLUMN = "label"

DEFAULT_DATASET_FILENAME = "training_dataset.csv"
DEFAULT_MODEL_FILENAME = "matching_model.pkl"
DEFAULT_METADATA_FILENAME = "matching_model_meta.json"