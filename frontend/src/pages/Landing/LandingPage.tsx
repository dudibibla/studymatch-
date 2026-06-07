import {useEffect, useState} from "react";
import "./LandingPage.css";
import {Link} from "react-router-dom";
import {getUserId} from "../../utils/storage";
import {getProfile} from "../../api/profiles.api";

export function LandingPage() {
    const userId = getUserId();
    const [loading, setLoading] = useState<boolean>(!!userId);

    useEffect(() => {
        if (!userId) return;

        let alive = true;
        setLoading(true);

        getProfile()
            .catch(() => {})
            .finally(() => {
                if (!alive) return;
                setLoading(false);
            });

        return () => {
            alive = false;
        };
    }, [userId]);

    return (
        <div className="landing-page">
            {loading && (
                <div className="landing-card">
                    <h1>Loading...</h1>
                </div>
            )}

            {!loading && (
                <div className="landing-card landing-card--hero">
                    <p className="hero-eyebrow">Personalized study matching</p>
                    <h1 className="hero-title">Study smarter, together.</h1>
                    <p className="hero-subtitle">
                        Find students who match your learning style, courses, and study goals.
                    </p>

                    <div className="hero-actions">
                        <Link to="/matches" className="hero-cta hero-cta--primary">
                            Find Matches
                        </Link>
                        <Link to="/questionnaire" className="hero-cta hero-cta--secondary">
                            My Study Type
                        </Link>
                        <Link to="/chat" className="hero-cta hero-cta--tertiary">
                            Open Chat
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}
