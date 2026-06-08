import { useEffect, useRef, useState } from "react";
import { deleteAvatar, getProfile, uploadAvatar, upsertProfile } from "../../api/profiles.api";
import type { Profile } from "../../api/profiles.api";
import "./MyProfilePage.css";
import { latinFieldError, cityError, phoneError } from "../../utils/validators";
import { DEGREE_OPTIONS, DEPARTMENT_OPTIONS, INSTITUTION_OPTIONS } from "../../constants/studyOptions";
import { AppSelect } from "../../components/ui/AppSelect";

const TRAIT_LABELS: Record<string, string> = {
    "1": "Very low", "2": "Low", "3": "Moderate", "4": "High", "5": "Very high",
};

function traitLabel(val?: number | null) {
    if (val == null) return "-";
    return TRAIT_LABELS[String(Math.round(val))] ?? String(val);
}

function getInitials(name?: string | null): string {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return (parts[0][0] ?? "?").toUpperCase();
    return ((parts[0][0] ?? "") + (parts[parts.length - 1][0] ?? "")).toUpperCase();
}

export function MyProfilePage() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);

    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveErr, setSaveErr] = useState<string | null>(null);

    const [avatarUploading, setAvatarUploading] = useState(false);
    const [avatarErr, setAvatarErr] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [institution, setInstitution] = useState("");
    const [city, setCity] = useState("");
    const [degreeType, setDegreeType] = useState("");
    const [department, setDepartment] = useState("");
    const [yearOfStudy, setYearOfStudy] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");

    useEffect(() => {
        let alive = true;
        getProfile()
            .then((p) => {
                if (!alive) return;
                setProfile(p);
            })
            .catch((e: any) => {
                if (!alive) return;
                setErr(e?.message ?? "Failed to load profile");
            })
            .finally(() => {
                if (!alive) return;
                setLoading(false);
            });
        return () => { alive = false; };
    }, []);

    function startEdit() {
        if (!profile) return;
        setInstitution(profile.institution ?? "");
        setCity(profile.city ?? "");
        setDegreeType(profile.degree_type ?? "");
        setDepartment(profile.department ?? "");
        setYearOfStudy(profile.year_of_study ?? "");
        setPhoneNumber(profile.phone_number ?? "");
        setSaveErr(null);
        setEditing(true);
    }

    const departmentErr = latinFieldError("Department", department);
    const cityErr = cityError(city);
    const phoneErr = phoneError(phoneNumber);

    const saveValid =
        institution !== "" &&
        !departmentErr &&
        department.trim().length >= 2 &&
        yearOfStudy !== "" &&
        !cityErr &&
        !phoneErr;

    async function onSave(e: React.FormEvent) {
        e.preventDefault();
        if (!profile || !saveValid) return;
        setSaveErr(null);
        setSaving(true);
        try {
            const updated = await upsertProfile({
                institution: institution.trim(),
                city: city.trim(),
                degree_type: degreeType.trim(),
                department: department.trim(),
                year_of_study: yearOfStudy.trim(),
                phone_number: phoneNumber.trim() || null,
            });
            setProfile((prev) => ({ ...prev!, ...updated }));
            setEditing(false);
        } catch (e: any) {
            setSaveErr(e?.message ?? "Failed to save");
        } finally {
            setSaving(false);
        }
    }

    async function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setAvatarErr(null);
        setAvatarUploading(true);
        try {
            const updated = await uploadAvatar(file);
            setProfile((prev) => prev ? { ...prev, avatar_url: updated.avatar_url, avatar_illustrated_url: updated.avatar_illustrated_url } : prev);
        } catch (err: any) {
            setAvatarErr(err?.message ?? "Upload failed");
        } finally {
            setAvatarUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    }

    async function onAvatarDelete(e: React.MouseEvent) {
        e.stopPropagation();
        setAvatarErr(null);
        setAvatarUploading(true);
        try {
            const updated = await deleteAvatar();
            setProfile((prev) => prev ? { ...prev, avatar_url: updated.avatar_url, avatar_illustrated_url: updated.avatar_illustrated_url } : prev);
        } catch (err: any) {
            setAvatarErr(err?.message ?? "Remove failed");
        } finally {
            setAvatarUploading(false);
        }
    }

    if (loading) return <div className="profile-page"><h1>Loading...</h1></div>;
    if (err) return <div className="profile-page"><div className="profile-error">{err}</div></div>;
    if (!profile) return <div className="profile-page"><div>No profile found.</div></div>;

    const heroSub = [profile.institution, profile.department].filter(Boolean).join(" · ");

    return (
        <div className="profile-page">
            <div className="profile-card">
                {/* Hero */}
                <div className="profile-hero">
                    <div className="profile-avatar-wrap" onClick={() => !avatarUploading && fileInputRef.current?.click()} title="Click to change photo">
                        {profile.avatar_illustrated_url || profile.avatar_url ? (
                            <img
                                className="profile-avatar profile-avatar--img"
                                src={profile.avatar_illustrated_url ?? profile.avatar_url ?? ""}
                                alt="Profile illustration"
                            />
                        ) : (
                            <div className="profile-avatar">{getInitials(profile.user?.full_name)}</div>
                        )}
                        <div className="profile-avatar-overlay">
                            {avatarUploading ? "..." : "📷"}
                        </div>
                        {(profile.avatar_url || profile.avatar_illustrated_url) && !avatarUploading && (
                            <button
                                type="button"
                                className="profile-avatar-remove"
                                onClick={onAvatarDelete}
                                title="Remove photo"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        style={{ display: "none" }}
                        onChange={onAvatarChange}
                    />
                    <div className="profile-hero-info">
                        <div className="profile-hero-name">{profile.user?.full_name ?? "-"}</div>
                        {heroSub && <div className="profile-hero-sub">{heroSub}</div>}
                        {avatarErr && <div className="profile-avatar-err">{avatarErr}</div>}
                    </div>
                    {!editing && (
                        <button type="button" className="profile-edit-fab" onClick={startEdit}>
                            Edit Profile
                        </button>
                    )}
                </div>

                {/* Content */}
                <div className="profile-body">
                    {!editing ? (
                        <>
                            {/* Quick-info chips */}
                            <div className="profile-chips-row">
                                {profile.degree_type && <span className="profile-chip">{profile.degree_type}</span>}
                                {profile.year_of_study && <span className="profile-chip">Year {profile.year_of_study}</span>}
                                {profile.city && <span className="profile-chip">{profile.city}</span>}
                                {profile.user?.email && <span className="profile-chip">{profile.user.email}</span>}
                                {profile.phone_number && <span className="profile-chip">{profile.phone_number}</span>}
                            </div>

                            {/* Study Type */}
                            <div className="profile-section">
                                <h2 className="profile-section-title">
                                    Your Study Type
                                    <a href="/questionnaire" className="profile-retake-link">Retake</a>
                                </h2>
                                {profile.cognitive_style == null ? (
                                    <div className="profile-no-traits">
                                        You haven't completed the questionnaire yet.{" "}
                                        <a href="/questionnaire">Take it now →</a>
                                    </div>
                                ) : (
                                    <div className="profile-traits">
                                        {[
                                            { label: "Learning style", val: profile.cognitive_style },
                                            { label: "Communication", val: profile.communication_style },
                                            { label: "Social style", val: profile.social_style },
                                            { label: "Motivation", val: profile.motivation_style },
                                        ].map(({ label, val }) => (
                                            <div key={label} className="profile-trait-row">
                                                <span className="profile-trait-label">{label}</span>
                                                <div className="profile-trait-bar-wrap">
                                                    <div
                                                        className="profile-trait-bar"
                                                        style={{ width: `${Math.round(((val ?? 0) / 5) * 100)}%` }}
                                                    />
                                                </div>
                                                <span className="profile-trait-badge">{traitLabel(val)}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <form onSubmit={onSave} style={{ display: "grid", gap: 12 }}>
                            <h2 className="profile-section-title">Edit Profile</h2>

                            <AppSelect
                                label="Institution"
                                value={institution}
                                options={INSTITUTION_OPTIONS}
                                onChange={setInstitution}
                                placeholder="Select institution"
                            />

                            <AppSelect
                                label="Department"
                                value={department}
                                options={DEPARTMENT_OPTIONS}
                                onChange={setDepartment}
                                placeholder="Select department"
                            />
                            {departmentErr && <div className="profile-hint">{departmentErr}</div>}

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                                <AppSelect
                                    label="Year of study"
                                    value={yearOfStudy}
                                    options={[1, 2, 3, 4, 5, 6, 7, 8].map((y) => String(y))}
                                    onChange={setYearOfStudy}
                                    placeholder="Select"
                                />
                                <AppSelect
                                    label="Degree"
                                    value={degreeType}
                                    options={DEGREE_OPTIONS}
                                    onChange={setDegreeType}
                                    placeholder="Select"
                                />
                            </div>

                            <label>
                                City
                                <input
                                    className="app-form-control"
                                    value={city}
                                    onChange={(e) => setCity(e.target.value)}
                                    placeholder="Jerusalem / ירושלים"
                                    maxLength={100}
                                />
                            </label>
                            {cityErr && <div className="profile-hint">{cityErr}</div>}

                            <label>
                                Phone number
                                <input
                                    className="app-form-control"
                                    value={phoneNumber}
                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                    placeholder="0541234567"
                                    maxLength={10}
                                />
                            </label>
                            {phoneErr && <div className="profile-hint">{phoneErr}</div>}

                            {saveErr && <div className="profile-error">{saveErr}</div>}

                            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                                <button
                                    type="button"
                                    className="profile-cancel-btn"
                                    onClick={() => { setEditing(false); setSaveErr(null); }}
                                >
                                    Cancel
                                </button>
                                <button type="submit" disabled={!saveValid || saving} style={{ flex: 1 }}>
                                    {saving ? "Saving..." : "Save changes"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
