// src/pages/Landing/LandingPage.tsx
import { useEffect, useState } from "react";
import "./LandingPage.css";
import { Link } from "react-router-dom";
import { getUserId } from "../../utils/storage";
import { getProfile } from "../../api/profiles.api";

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

  if (!userId) {
    return (
      <div className="landing-page">
        <div>
          <h1>Welcome!</h1>
          <p>You are browsing as Guest.</p>

          <Link to="/register">
            <button type="button">Start</button>
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="landing-page">
        <div>
          <h1>Loading...</h1>
        </div>
      </div>
    );
  }

  if (mode === "logged_no_traits") {
    return (
      <div className="landing-page">
        <div>
          <h1>Welcome {name ?? ""}</h1>
          <p>Let’s get to know you better.</p>

          <Link to="/questionnaire">
            <button type="button">Start questionnaire</button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="landing-page">
      <div>
        <h1>Hello {name ?? ""}</h1>
        <p>Ready to find a study match?</p>

        <div style={{ display: "flex", gap: 10 }}>
          <Link to="/matches">
            <button type="button">New match request</button>
          </Link>

          <Link to="/status">
            <button type="button">My statuses</button>
          </Link>
        </div>
      </div>
    </div>
  );
}