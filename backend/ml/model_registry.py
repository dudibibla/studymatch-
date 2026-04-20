from __future__ import annotations

import json
from datetime import datetime

from ml.constants import MODELS_DIR, DEFAULT_METADATA_FILENAME


def _metadata_path():
    return MODELS_DIR / DEFAULT_METADATA_FILENAME


def save_model_metadata(data: dict):
    payload = {
        "saved_at": datetime.utcnow().isoformat(),
        **data,
    }

    path = _metadata_path()
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return path


def get_latest_model_metadata():
    path = _metadata_path()
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))