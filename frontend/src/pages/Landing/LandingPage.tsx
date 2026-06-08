import {useEffect, useState} from "react";
import "./LandingPage.css";
import {Link} from "react-router-dom";
import {getUserId} from "../../utils/storage";
import {getProfile} from "../../api/profiles.api";

export function LandingPage() {
    const [userId, setUserId] = useState<number | null>(() => getUserId());

    useEffect(() => {
        const syncAuthState = () => {
            setUserId(getUserId());
        };

        window.addEventListener("auth-changed", syncAuthState);
        window.addEventListener("storage", syncAuthState);

        return () => {
            window.removeEventListener("auth-changed", syncAuthState);
            window.removeEventListener("storage", syncAuthState);
        };
    }, []);

    useEffect(() => {
        if (!userId) return;

        let alive = true;

        getProfile()
            .catch(() => {
                if (!alive) return;
                setUserId(getUserId());
            });

        return () => {
            alive = false;
        };
    }, [userId]);

    return (
        <div className="landing-page">
            <div className="landing-card landing-card--hero">
                {userId ? <LoggedInHero /> : <GuestHero />}
            </div>
        </div>
    );
}

function GuestHero() {
    return (
        <>
            <p className="hero-eyebrow">Personalized study matching</p>
            <h1 className="hero-title">Find your perfect study match.</h1>
            <p className="hero-subtitle">
                StudyMatch helps students connect with the right partners based on learning style,
                goals, and shared courses.
            </p>
            <p className="hero-supporting">Learn better together - with students who fit the way you study.</p>

            <div className="hero-actions">
                <Link to="/register" className="hero-cta hero-cta--primary">
                    Get Started
                </Link>
                <Link to="/login" className="hero-cta hero-cta--secondary">
                    Log In
                </Link>
            </div>
        </>
    );
}

function LoggedInHero() {
    return (
        <>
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
        </>
    );
}
