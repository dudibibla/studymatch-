import logging

from django.db import transaction
from django.http import HttpResponse
from rest_framework import status
from rest_framework.decorators import api_view, authentication_classes, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from matching.models import UserPreferenceWeights
from ml.predict import predict_match_probability
from .models import AvatarImage, DismissedSuggestion, StudentAnswer, StudentProfile
from .serializers import StudentAnswersSubmitSerializer, StudentProfileSerializer
from .utils import cartoonify, crop_and_resize

logger = logging.getLogger(__name__)

COG = ["COG_1", "COG_2", "COG_3"]
COMM = ["COMM_1", "COMM_2", "COMM_3"]
SOC = ["SOC_1", "SOC_2", "SOC_3"]
MOT = ["MOT_1", "MOT_2", "MOT_3"]
ALL_CODES = set(COG + COMM + SOC + MOT)


def _avg(ans: dict, codes: list[str]) -> float:
    return sum(ans[c] for c in codes) / len(codes)


def _get_or_create_weights(user):
    weights, _ = UserPreferenceWeights.objects.get_or_create(
        user=user,
        defaults={
            "w_traits": 1.0,
            "w_institution": 1.0,
            "w_department": 1.0,
            "w_year": 1.0,
            "w_city": 1.5,
        },
    )
    return weights


def _norm_text(value) -> str:
    return " ".join(str(value or "").strip().lower().split())


CITY_ALIASES = {
    "beer sheva": "beer sheva",
    "beersheba": "beer sheva",
    "be'er sheva": "beer sheva",
    "באר שבע": "beer sheva",
    "tel aviv": "tel aviv",
    "tel-aviv": "tel aviv",
    "תל אביב": "tel aviv",
    "jerusalem": "jerusalem",
    "ירושלים": "jerusalem",
    "haifa": "haifa",
    "חיפה": "haifa",
    "ramat gan": "ramat gan",
    "רמת גן": "ramat gan",
    "petah tikva": "petah tikva",
    "פתח תקווה": "petah tikva",
    "פתח תקוה": "petah tikva",
    "herzliya": "herzliya",
    "הרצליה": "herzliya",
    "rishon lezion": "rishon lezion",
    "rishon le zion": "rishon lezion",
    "ראשון לציון": "rishon lezion",
}


def _norm_city(value) -> str:
    normalized = _norm_text(value)
    return CITY_ALIASES.get(normalized, normalized)


def _year_similarity(my_year, candidate_year) -> float:
    try:
        my_value = int(str(my_year).strip())
        candidate_value = int(str(candidate_year).strip())
    except (TypeError, ValueError):
        return 1.0 if _norm_text(my_year) and _norm_text(my_year) == _norm_text(candidate_year) else 0.0

    diff = abs(my_value - candidate_value)
    if diff == 0:
        return 1.0
    if diff == 1:
        return 0.5
    return 0.0


@api_view(["GET", "POST"])
def me_profile(request):
    ctx = {"request": request}

    if request.method == "GET":
        try:
            profile = StudentProfile.objects.select_related("user").get(user=request.user)
        except StudentProfile.DoesNotExist:
            return Response({"detail": "Profile not found"}, status=status.HTTP_404_NOT_FOUND)

        return Response(StudentProfileSerializer(profile, context=ctx).data)

    try:
        profile = StudentProfile.objects.select_related("user").get(user=request.user)
        serializer = StudentProfileSerializer(profile, data=request.data, partial=True, context=ctx)
    except StudentProfile.DoesNotExist:
        serializer = StudentProfileSerializer(data=request.data, context=ctx)

    serializer.is_valid(raise_exception=True)
    obj = serializer.save(user=request.user)
    return Response(StudentProfileSerializer(obj, context=ctx).data)


@api_view(["GET", "POST"])
def submit_answers(request):
    if request.method == "GET":
        answers = StudentAnswer.objects.filter(user=request.user).values("question_code", "value")
        return Response({a["question_code"]: a["value"] for a in answers})

    serializer = StudentAnswersSubmitSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    try:
        profile = StudentProfile.objects.get(user=request.user)
    except StudentProfile.DoesNotExist:
        return Response({"detail": "Create profile first"}, status=status.HTTP_409_CONFLICT)

    answers = serializer.validated_data["answers"]

    unknown = [k for k in answers.keys() if k not in ALL_CODES]
    if unknown:
        return Response({"detail": f"Unknown question codes: {unknown}"}, status=status.HTTP_400_BAD_REQUEST)

    missing = [c for c in ALL_CODES if c not in answers]
    if missing:
        return Response({"detail": f"Missing question codes: {missing}"}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        StudentAnswer.objects.filter(user=request.user).delete()
        StudentAnswer.objects.bulk_create([
            StudentAnswer(user=request.user, question_code=code, value=value)
            for code, value in answers.items()
        ])

    profile.cognitive_style = _avg(answers, COG)
    profile.communication_style = _avg(answers, COMM)
    profile.social_style = _avg(answers, SOC)
    profile.motivation_style = _avg(answers, MOT)
    profile.save(update_fields=[
        "cognitive_style",
        "communication_style",
        "social_style",
        "motivation_style",
    ])

    return Response({"message": "Traits computed successfully"})


@api_view(["GET"])
def get_suggestions(request):
    try:
        limit = int(request.query_params.get("limit", 10))
    except (TypeError, ValueError):
        limit = 10
    limit = max(1, min(limit, 50))

    try:
        me = StudentProfile.objects.select_related("user").get(user=request.user)
    except StudentProfile.DoesNotExist:
        return Response({"detail": "Profile not found"}, status=status.HTTP_404_NOT_FOUND)

    if None in (me.cognitive_style, me.communication_style, me.social_style, me.motivation_style):
        return Response(
            {"detail": "Submit answers first to compute traits"},
            status=status.HTTP_409_CONFLICT,
        )

    _get_or_create_weights(request.user)
    dismissed_ids = DismissedSuggestion.objects.filter(user=request.user).values_list("dismissed_user_id", flat=True)
    candidates = StudentProfile.objects.select_related("user").exclude(user=request.user).exclude(user_id__in=dismissed_ids)

    candidates = candidates.filter(
        cognitive_style__isnull=False,
        communication_style__isnull=False,
        social_style__isnull=False,
        motivation_style__isnull=False,
    )

    # collect profile ids that have an avatar (no binary data loaded)
    avatar_profile_ids = set(
        AvatarImage.objects.filter(profile__in=candidates).values_list("profile_id", flat=True)
    )

    def score(profile: StudentProfile) -> tuple[float, dict, list[str]]:
        trait_diff = (
                abs(me.cognitive_style - profile.cognitive_style)
                + abs(me.communication_style - profile.communication_style)
                + abs(me.social_style - profile.social_style)
                + abs(me.motivation_style - profile.motivation_style)
        )
        traits_sim = max(0.0, 1.0 - (trait_diff / 12.0))

        # Categorical signals use partial credit instead of a hard 0 on a
        # mismatch: a different city/institution still leaves a meaningful base,
        # so a strong study-style match is not crushed by geography alone.
        my_city = _norm_city(me.city)
        candidate_city = _norm_city(profile.city)
        city_missing = not my_city or not candidate_city
        if city_missing:
            city_sim = 0.6
        else:
            city_sim = 1.0 if my_city == candidate_city else 0.55

        my_institution = _norm_text(me.institution)
        candidate_institution = _norm_text(profile.institution)
        institution_missing = not my_institution or not candidate_institution
        if institution_missing:
            inst_sim = 0.6
        else:
            inst_sim = 1.0 if my_institution == candidate_institution else 0.5

        my_department = _norm_text(me.department)
        candidate_department = _norm_text(profile.department)
        department_missing = not my_department or not candidate_department
        if department_missing:
            dept_sim = 0.6
        else:
            dept_sim = 1.0 if my_department == candidate_department else 0.55

        year_sim = _year_similarity(me.year_of_study, profile.year_of_study)

        my_degree = _norm_text(me.degree_type)
        candidate_degree = _norm_text(profile.degree_type)
        degree_sim = 1.0 if my_degree and my_degree == candidate_degree else 0.4

        # Balanced weighting: study style leads, but city and institution keep a
        # real say so co-located matches still rank highest.
        final_score = (
            traits_sim * 0.45
            + city_sim * 0.22
            + inst_sim * 0.18
            + dept_sim * 0.08
            + year_sim * 0.04
            + degree_sim * 0.03
        )

        reasons = []
        if traits_sim >= 0.75:
            reasons.append("Similar study style")
        if city_sim == 1.0:
            reasons.append("Same city")
        if inst_sim == 1.0:
            reasons.append("Same institution")
        if dept_sim == 1.0:
            reasons.append("Same department")
        if year_sim == 1.0:
            reasons.append("Same year")
        elif year_sim == 0.5:
            reasons.append("Nearby year")
        if degree_sim == 1.0:
            reasons.append("Same degree")

        signals = {
            "same_city": city_sim == 1.0,
            "same_institution": inst_sim == 1.0,
            "same_department": dept_sim == 1.0,
            "same_year": year_sim == 1.0,
        }

        return min(1.0, final_score), signals, reasons

    ranked_candidates = []

    for profile in candidates:
        final, signals, reasons = score(profile)
        ml = predict_match_probability(request.user, profile.user)
        has_avatar = profile.id in avatar_profile_ids
        base = request.build_absolute_uri(f"/profiles/avatar/{profile.id}")
        ranked_candidates.append({
            "user_id": profile.user_id,
            "profile_id": profile.id,
            "score": final,
            "ml_score": ml,
            "final_score": final,
            "full_name": profile.user.first_name or profile.user.username,
            "institution": profile.institution,
            "city": profile.city,
            "department": profile.department,
            "year_of_study": profile.year_of_study,
            "reasons": reasons,
            "avatar_url": f"{base}/display" if has_avatar else None,
            "avatar_illustrated_url": f"{base}/illustrated" if has_avatar else None,
            "_sort": (
                final,
                signals["same_city"],
                signals["same_institution"],
                signals["same_department"],
                signals["same_year"],
                -profile.user_id,
            ),
        })

    ranked = sorted(
        ranked_candidates,
        key=lambda item: item["_sort"],
        reverse=True,
    )[:limit]

    for item in ranked:
        item.pop("_sort", None)

    return Response({"count": len(ranked), "results": ranked})


@api_view(["POST", "DELETE"])
@parser_classes([MultiPartParser])
def avatar_view(request):
    try:
        profile = StudentProfile.objects.get(user=request.user)
    except StudentProfile.DoesNotExist:
        return Response({"detail": "Profile not found"}, status=status.HTTP_404_NOT_FOUND)

    ctx = {"request": request}

    if request.method == "DELETE":
        AvatarImage.objects.filter(profile=profile).delete()
        return Response(StudentProfileSerializer(profile, context=ctx).data)

    # POST — upload + crop
    if "avatar" not in request.FILES:
        return Response({"detail": "No file provided"}, status=status.HTTP_400_BAD_REQUEST)

    file = request.FILES["avatar"]
    allowed = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed:
        return Response({"detail": "Only JPEG, PNG and WebP images are supported"}, status=status.HTTP_400_BAD_REQUEST)

    if file.size > 8 * 1024 * 1024:
        return Response({"detail": "File too large (max 8 MB)"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        crop_x = float(request.data.get("crop_x", 0))
        crop_y = float(request.data.get("crop_y", 0))
        crop_w = float(request.data.get("crop_w", 1))
        crop_h = float(request.data.get("crop_h", 1))
    except (TypeError, ValueError):
        return Response({"detail": "Invalid crop coordinates"}, status=status.HTTP_400_BAD_REQUEST)

    original_bytes = file.read()
    display_bytes = crop_and_resize(original_bytes, crop_x, crop_y, crop_w, crop_h)

    illustrated_bytes = None
    try:
        illustrated_bytes = cartoonify(display_bytes)
    except Exception:
        logger.exception("cartoonify failed for profile %s", profile.id)

    AvatarImage.objects.update_or_create(
        profile=profile,
        defaults={
            "content_type": "image/jpeg",
            "original": original_bytes,
            "display": display_bytes,
            "illustrated": illustrated_bytes,
            "crop_x": crop_x,
            "crop_y": crop_y,
            "crop_w": crop_w,
            "crop_h": crop_h,
        },
    )

    return Response(StudentProfileSerializer(profile, context=ctx).data)


@api_view(["POST"])
def recrop_avatar(request):
    """Re-crop existing avatar without re-uploading."""
    try:
        profile = StudentProfile.objects.get(user=request.user)
        ai = profile.avatar_image
    except (StudentProfile.DoesNotExist, AvatarImage.DoesNotExist):
        return Response({"detail": "No avatar to re-crop"}, status=status.HTTP_404_NOT_FOUND)

    try:
        crop_x = float(request.data.get("crop_x", 0))
        crop_y = float(request.data.get("crop_y", 0))
        crop_w = float(request.data.get("crop_w", 1))
        crop_h = float(request.data.get("crop_h", 1))
    except (TypeError, ValueError):
        return Response({"detail": "Invalid crop coordinates"}, status=status.HTTP_400_BAD_REQUEST)

    original_bytes = bytes(ai.original)
    display_bytes = crop_and_resize(original_bytes, crop_x, crop_y, crop_w, crop_h)

    illustrated_bytes = None
    try:
        illustrated_bytes = cartoonify(display_bytes)
    except Exception:
        logger.exception("cartoonify failed on recrop for profile %s", profile.id)

    ai.display = display_bytes
    ai.illustrated = illustrated_bytes
    ai.crop_x = crop_x
    ai.crop_y = crop_y
    ai.crop_w = crop_w
    ai.crop_h = crop_h
    ai.save()

    ctx = {"request": request}
    return Response(StudentProfileSerializer(profile, context=ctx).data)


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def serve_avatar(request, profile_id: int, variant: str):
    """
    Serve avatar binary data directly from the database.
    variant: display | illustrated | original

    Public on purpose: these URLs are loaded via <img> tags, which cannot send
    the Authorization header. Avatars are non-sensitive display images.
    """
    if variant not in ("display", "illustrated", "original"):
        return HttpResponse(status=404)

    try:
        ai = AvatarImage.objects.only(variant, "content_type", "updated_at").get(profile_id=profile_id)
    except AvatarImage.DoesNotExist:
        return HttpResponse(status=404)

    data = bytes(getattr(ai, variant) or b"")
    if not data:
        return HttpResponse(status=404)

    response = HttpResponse(data, content_type=ai.content_type)
    response["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


@api_view(["POST"])
def dismiss_suggestion(request, user_id: int):
    from django.contrib.auth.models import User

    try:
        target = User.objects.get(pk=user_id)
    except User.DoesNotExist:
        return Response({"detail": "User not found"}, status=status.HTTP_404_NOT_FOUND)

    DismissedSuggestion.objects.get_or_create(user=request.user, dismissed_user=target)
    return Response(status=status.HTTP_204_NO_CONTENT)
