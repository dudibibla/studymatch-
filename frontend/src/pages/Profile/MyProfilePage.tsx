import {useEffect, useState} from "react";
import {getProfile} from "../../api/profiles.api";
import type {Profile} from "../../api/profiles.api";
import "./MyProfilePage.css";


export function MyProfilePage() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);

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

        return () => {
            alive = false;
        };
    }, []);

    if (loading) {
        return (
            <div className="profile-page">
                <h1>Loading...</h1>
            </div>
        );
    }
    if (err) {
        return (
            <div className="profile-page">
                <div style={{color: "crimson"}}>{err}</div>
            </div>
        );
    }
    if (err) return <div style={{color: "crimson"}}>{err}</div>;
    if (!profile) {
        return (
            <div className="profile-page">
                <div>No profile found.</div>
            </div>
        );
    }

    return (
        <div className="profile-page">
            <div style={{maxWidth: 600}}>
                <h1>My Profile</h1>
                <p><b>Name:</b> {profile.user?.full_name ?? "-"}</p>
                <p><b>City:</b> {profile.city ?? "-"}</p>
                <p><b>Email:</b> {profile.user?.email ?? "-"}</p>

                <p><b>Institution:</b> {profile.institution}</p>
                <p><b>Degree:</b> {profile.degree_type}</p>
                <p><b>Department:</b> {profile.department}</p>
                <p><b>Year:</b> {profile.year_of_study}</p>
                <p><b>Phone:</b> {profile.phone_number ?? "-"}</p>

                <hr/>

                <h2>Computed Traits</h2>
                <p><b>Cognitive:</b> {profile.cognitive_style ?? "-"}</p>
                <p><b>Communication:</b> {profile.communication_style ?? "-"}</p>
                <p><b>Social:</b> {profile.social_style ?? "-"}</p>
                <p><b>Motivation:</b> {profile.motivation_style ?? "-"}</p>
            </div>
        </div>
    );
}
