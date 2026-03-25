import { Link } from "react-router-dom";
import { clearAuth, getUserId } from "../../utils/storage";
import { useEffect, useState } from "react";

export function TopBar() {
  const [userId, setUserIdState] = useState<number | null>(getUserId());

  useEffect(() => {
    const handler = () => setUserIdState(getUserId());
    window.addEventListener("auth-changed", handler);
    window.addEventListener("storage", handler);

    return () => {
      window.removeEventListener("auth-changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  function onLogout() {
    clearAuth();
    window.location.href = "/";
  }

  return (
    <header style={{ borderBottom: "1px solid #e5e7eb", padding: "12px 16px" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto", display: "flex", alignItems: "center", gap: 12 }}>
        <Link to="/" style={{ fontWeight: 800, textDecoration: "none", color: "inherit" }}>
          StudyMatch
        </Link>

        <div style={{ marginInlineStart: "auto", display: "flex", gap: 8 }}>
          {!userId ? (
            <>
              <Link to="/register">
                <button type="button">Register</button>
              </Link>
              <Link to="/login">
                <button type="button">Login</button>
              </Link>
            </>
          ) : (
            <>
              <Link to="/matches">
                <button type="button">Matches</button>
              </Link>

              <Link to="/status">
                <button type="button">Status</button>
              </Link>

              <Link to="/questionnaire">
                <button type="button">Questionnaire</button>
              </Link>

              <Link to="/me">
                <button type="button">Profile</button>
              </Link>

              <button type="button" onClick={onLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}