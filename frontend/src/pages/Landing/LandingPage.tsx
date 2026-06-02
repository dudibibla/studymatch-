import {useEffect, useState} from "react";
import "./LandingPage.css";
import {Link} from "react-router-dom";
import {getUserId} from "../../utils/storage";
import {getProfile} from "../../api/profiles.api";

type Mode = "guest" | "logged_no_traits" | "logged_with_traits";

export function LandingPage() {
    const userId = getUserId();

    const [mode, setMode] = useState<Mode>(userId ? "logged_no_traits" : "guest");
    const [name, setName] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(!!userId);

    useEffect(() => {
        if (!userId) return;

        let alive = true;
        setLoading(true);

        getProfile()
            .then((p: any) => {
                if (!alive) return;

                const maybeName = p?.full_name ?? p?.user?.full_name ?? p?.user_full_name ?? null;
                setName(maybeName);

                const hasTraits =
                    !!p?.traits ||
                    p?.cognitive_style != null ||
                    p?.communication_style != null ||
                    p?.social_style != null ||
                    p?.motivation_style != null;

                setMode(hasTraits ? "logged_with_traits" : "logged_no_traits");
            })
            .catch(() => {
                if (!alive) return;
                setMode("logged_no_traits");
            })
            .finally(() => {
                if (!alive) return;
                setLoading(false);
            });

        return () => {
            alive = false;
        };
    }, [userId]);

    let headerTitle = "Welcome!";
    let subTitle = "You are browsing as Guest.";

    if (userId && !loading) {
        if (mode === "logged_with_traits") {
            headerTitle = `Hello ${name ?? ""}`;
            subTitle = "Ready to find a study match?";
        } else {
            headerTitle = `Welcome ${name ?? ""}`;
            subTitle = "Let’s get to know you better.";
        }
    }

    return (
        <div className="landing-page">
            {loading && (
                <div className="landing-card">
                    <h1>Loading...</h1>
                </div>
            )}

            {!loading && mode === "guest" && (
                <div className="landing-card landing-card--hero">
                    <div className="hero-badge">For students, by students</div>
                    <h1 className="hero-title">Find your perfect study partner</h1>
                    <p className="hero-subtitle">
                        StudyMatch connects you with students who share your learning style,
                        field of study, and schedule — so every session actually works.
                    </p>

                    <div className="hero-proof">
                        <span>Smart compatibility matching</span>
                        <span>Real students, real results</span>
                        <span>Free forever</span>
                    </div>

                    <Link to="/register" className="hero-cta">
                        Get matched — it’s free
                    </Link>
                    <p className="hero-login-hint">
                        Already have an account?{" "}
                        <Link to="/login" className="hero-link">Sign in</Link>
                    </p>
                </div>
            )}

            {!loading && userId && mode === "logged_no_traits" && (
                <div className="landing-card">
                    <h1>{headerTitle}</h1>
                    <p>{subTitle}</p>

                    <Link to="/questionnaire">
                        <button type="button">Start questionnaire</button>
                    </Link>
                </div>
            )}

            {!loading && userId && mode === "logged_with_traits" && (
                <div className="logged-hero">
                    <h1 className="wall-text-animated">
                        {["Ready", "to", "find", "a", "study", "match?"].map((word, i) => (
                            <span
                                key={i}
                                className="wall-word"
                                style={{ animationDelay: `${i * 0.13}s` }}
                            >
                                {word}
                            </span>
                        ))}
                    </h1>
                    <Link to="/matches" className="go-matches-btn">
                        Go to Matches
                    </Link>
                </div>
            )}
        </div>
    );
}