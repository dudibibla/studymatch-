from django.db import transaction
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from matching.models import UserPreferenceWeights
from ml.predict import predict_match_probability
from .models import DismissedSuggestion, StudentAnswer, StudentProfile
from .serializers import StudentAnswersSubmitSerializer, StudentProfileSerializer
from .utils import cartoonify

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

    same_institution = request.query_params.get("same_institution", "false").lower() == "true"
    same_department = request.query_params.get("same_department", "false").lower() == "true"

    try:
        me = StudentProfile.objects.select_related("user").get(user=request.user)
    except StudentProfile.DoesNotExist:
        return Response({"detail": "Profile not found"}, status=status.HTTP_404_NOT_FOUND)

    if None in (me.cognitive_style, me.communication_style, me.social_style, me.motivation_style):
        return Response(
            {"detail": "Submit answers first to compute traits"},
            status=status.HTTP_409_CONFLICT,
        )

    weights = _get_or_create_weights(request.user)
    dismissed_ids = DismissedSuggestion.objects.filter(user=request.user).values_list("dismissed_user_id", flat=True)
    candidates = StudentProfile.objects.select_related("user").exclude(user=request.user).exclude(user_id__in=dismissed_ids)

    if same_institution:
        candidates = candidates.filter(institution=me.institution)
    if same_department:
        candidates = candidates.filter(department=me.department)

    candidates = candidates.filter(
        cognitive_style__isnull=False,
        communication_style__isnull=False,
        social_style__isnull=False,
        motivation_style__isnull=False,
    )

    def score(profile: StudentProfile) -> float:
        trait_diff = (
                abs(me.cognitive_style - profile.cognitive_style)
                + abs(me.communication_style - profile.communication_style)
                + abs(me.social_style - profile.social_style)
                + abs(me.motivation_style - profile.motivation_style)
        )
        traits_sim = max(0.0, 1.0 - (trait_diff / 12.0))

        inst_sim = 1.0 if me.institution == profile.institution else 0.0
        city_sim = 0.5 if (not me.city or not profile.city) else (1.0 if me.city == profile.city else 0.0)
        dept_sim = 1.0 if me.department == profile.department else 0.0
        year_sim = 1.0 if me.year_of_study == profile.year_of_study else 0.0

        # Traits are the primary signal; location adds bonus points
        bonus = inst_sim * 0.15 + city_sim * 0.05 + dept_sim * 0.15 + year_sim * 0.05
        return min(1.0, traits_sim + bonus)

    ranked_candidates = []

    for profile in candidates:
        s = score(profile)
        ml = predict_match_probability(request.user, profile.user)

        final = s

        ranked_candidates.append({
            "user_id": profile.user_id,
            "profile_id": profile.id,
            "score": s,
            "ml_score": ml,
            "final_score": final,
            "full_name": profile.user.first_name or profile.user.username,
            "institution": profile.institution,
            "city": profile.city,
            "department": profile.department,
            "year_of_study": profile.year_of_study,
        })

    ranked = sorted(
        ranked_candidates,
        key=lambda item: item["final_score"],
        reverse=True,
    )[:limit]

    return Response({"count": len(ranked), "results": ranked})


@api_view(["POST", "DELETE"])
@parser_classes([MultiPartParser])
def avatar_view(request):
    try:
        profile = StudentProfile.objects.get(user=request.user)
    except StudentProfile.DoesNotExist:
        return Response({"detail": "Profile not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "DELETE":
        if profile.avatar:
            profile.avatar.delete(save=False)
        if profile.avatar_illustrated:
            profile.avatar_illustrated.delete(save=False)
        profile.avatar = None
        profile.avatar_illustrated = None
        profile.save(update_fields=["avatar", "avatar_illustrated"])
        return Response(StudentProfileSerializer(profile, context={"request": request}).data)

    # POST — upload new avatar
    if "avatar" not in request.FILES:
        return Response({"detail": "No file provided"}, status=status.HTTP_400_BAD_REQUEST)

    file = request.FILES["avatar"]
    allowed = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed:
        return Response({"detail": "Only JPEG, PNG and WebP images are supported"}, status=status.HTTP_400_BAD_REQUEST)

    if file.size > 8 * 1024 * 1024:
        return Response({"detail": "File too large (max 8 MB)"}, status=status.HTTP_400_BAD_REQUEST)

    if profile.avatar:
        profile.avatar.delete(save=False)
    if profile.avatar_illustrated:
        profile.avatar_illustrated.delete(save=False)

    profile.avatar = file
    profile.save(update_fields=["avatar"])

    try:
        illustrated_path = cartoonify(profile.avatar.path)
        profile.avatar_illustrated = illustrated_path
        profile.save(update_fields=["avatar_illustrated"])
    except Exception:
        pass

    return Response(StudentProfileSerializer(profile, context={"request": request}).data)


@api_view(["POST"])
def dismiss_suggestion(request, user_id: int):
    from django.contrib.auth.models import User

    try:
        target = User.objects.get(pk=user_id)
    except User.DoesNotExist:
        return Response({"detail": "User not found"}, status=status.HTTP_404_NOT_FOUND)

    DismissedSuggestion.objects.get_or_create(user=request.user, dismissed_user=target)
    return Response(status=status.HTTP_204_NO_CONTENT)
