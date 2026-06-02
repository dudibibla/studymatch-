import { useEffect, useState } from "react";
import { getProfile, upsertProfile } from "../../api/profiles.api";
import type { Profile } from "../../api/profiles.api";
import "./MyProfilePage.css";
import { latinFieldError, phoneError } from "../../utils/validators";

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

    const institutionErr = latinFieldError("Institution", institution);
    const departmentErr = latinFieldError("Department", department);
    const cityErr = latinFieldError("City", city);
    const phoneErr = phoneError(phoneNumber);

    const saveValid =
        !institutionErr &&
        institution.trim().length >= 2 &&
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

    if (loading) return <div className="profile-page"><h1>Loading...</h1></div>;
    if (err) return <div className="profile-page"><div className="profile-error">{err}</div></div>;
    if (!profile) return <div className="profile-page"><div>No profile found.</div></div>;

    const heroSub = [profile.institution, profile.department].filter(Boolean).join(" · ");

    return (
        <div className="profile-page">
            <div>
                {/* Hero */}
                <div className="profile-hero">
                    <div className="profile-avatar">{getInitials(profile.user?.full_name)}</div>
                    <div className="profile-hero-info">
                        <div className="profile-hero-name">{profile.user?.full_name ?? "-"}</div>
                        {heroSub && <div className="profile-hero-sub">{heroSub}</div>}
                    </div>
                    {!editing && (
                        <button type="button" className="profile-edit-fab" onClick={startEdit} title="Edit profile">
                            ✏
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

                            <label>
                                Institution
                                <input value={institution} onChange={(e) => setInstitution(e.target.value)} />
                            </label>
                            {institutionErr && <div className="profile-hint">{institutionErr}</div>}

                            <label>
                                Department
                                <input value={department} onChange={(e) => setDepartment(e.target.value)} />
                            </label>
                            {departmentErr && <div className="profile-hint">{departmentErr}</div>}

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                                <label>
                                    Year of study
                                    <select value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)}>
                                        <option value="">Select</option>
                                        {[1, 2, 3, 4, 5, 6, 7, 8].map((y) => (
                                            <option key={y} value={String(y)}>{y}</option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    Degree
                                    <select value={degreeType} onChange={(e) => setDegreeType(e.target.value)}>
                                        <option value="">Select</option>
                                        <option value="B.Sc.">B.Sc.</option>
                                        <option value="B.A.">B.A.</option>
                                        <option value="M.Sc.">M.Sc.</option>
                                        <option value="M.A.">M.A.</option>
                                        <option value="Ph.D.">Ph.D.</option>
                                        <option value="LLB">LLB</option>
                                        <option value="M.D.">M.D.</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </label>
                            </div>

                            <label>
                                City
                                <input value={city} onChange={(e) => setCity(e.target.value)} />
                            </label>
                            {cityErr && <div className="profile-hint">{cityErr}</div>}

                            <label>
                                Phone number
                                <input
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
