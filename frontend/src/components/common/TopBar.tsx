import { Link } from "react-router-dom";
import { clearAuth, getUserId } from "../../utils/storage";
import { useEffect, useState } from "react";
import "./TopBar.css";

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
    <header className="topbar">
      <Link to="/" className="topbar__brand">
        StudyMatch
      </Link>

      <nav className="topbar__nav">
        {!userId ? (
          <>
            <Link to="/register" className="topbar__link">Register</Link>
            <Link to="/login" className="topbar__link">Login</Link>
          </>
        ) : (
          <>
            <Link to="/matches" className="topbar__link">🎯 Matches</Link>
            <Link to="/status" className="topbar__link">📅 My Sessions</Link>
            <Link to="/questionnaire" className="topbar__link">🧬 My Type</Link>
            <Link to="/chat" className="topbar__link">💬 Chat</Link>
            <Link to="/me" className="topbar__link">👤 Profile</Link>
            <button type="button" className="topbar__link topbar__button" onClick={onLogout}>
              Logout
            </button>
          </>
        )}
      </nav>
    </header>
  );
}