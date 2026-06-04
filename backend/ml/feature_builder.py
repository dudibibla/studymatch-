from __future__ import annotations

from typing import Dict


def _safe_float(value, default: float = 0.0) -> float:
    if value is None:
        return default
    return float(value)


def _compute_basic_current_score(profile_a, profile_b) -> float:
    same_institution = 1.0 if profile_a.institution == profile_b.institution else 0.0
    same_department = 1.0 if profile_a.department == profile_b.department else 0.0
    same_year = 1.0 if profile_a.year_of_study == profile_b.year_of_study else 0.0

    if not profile_a.city or not profile_b.city:
        same_city = 0.5
    else:
        same_city = 1.0 if profile_a.city == profile_b.city else 0.0

    diff_cognitive = abs(_safe_float(profile_a.cognitive_style) - _safe_float(profile_b.cognitive_style))
    diff_communication = abs(_safe_float(profile_a.communication_style) - _safe_float(profile_b.communication_style))
    diff_social = abs(_safe_float(profile_a.social_style) - _safe_float(profile_b.social_style))
    diff_motivation = abs(_safe_float(profile_a.motivation_style) - _safe_float(profile_b.motivation_style))

    total_diff = diff_cognitive + diff_communication + diff_social + diff_motivation
    traits_sim = max(0.0, 1.0 - (total_diff / 16.0))

    return traits_sim * 0.7 + (same_institution + same_city + same_department + same_year) / 4 * 0.3


def build_pair_features(user_a, user_b) -> Dict[str, float]:
    profile_a = user_a.student_profile
    profile_b = user_b.student_profile

    if not profile_a.city or not profile_b.city:
        same_city = 0.5
    else:
        same_city = 1.0 if profile_a.city == profile_b.city else 0.0

    return {
        "same_institution": float(profile_a.institution == profile_b.institution),
        "same_city": same_city,
        "same_department": float(profile_a.department == profile_b.department),
        "same_year": float(profile_a.year_of_study == profile_b.year_of_study),
        "diff_cognitive": abs(_safe_float(profile_a.cognitive_style) - _safe_float(profile_b.cognitive_style)),
        "diff_communication": abs(
            _safe_float(profile_a.communication_style) - _safe_float(profile_b.communication_style)
        ),
        "diff_social": abs(_safe_float(profile_a.social_style) - _safe_float(profile_b.social_style)),
        "diff_motivation": abs(_safe_float(profile_a.motivation_style) - _safe_float(profile_b.motivation_style)),
        "current_score": _compute_basic_current_score(profile_a, profile_b),
    }