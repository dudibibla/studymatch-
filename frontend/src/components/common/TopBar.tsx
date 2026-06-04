import { Link, NavLink } from "react-router-dom";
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
            <NavLink to="/register" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Register</NavLink>
            <NavLink to="/login" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Login</NavLink>
          </>
        ) : (
          <>
            <NavLink to="/matches" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Matches</NavLink>
            <NavLink to="/status" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>My Sessions</NavLink>
            <NavLink to="/questionnaire" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>My Type</NavLink>
            <NavLink to="/chat" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Chat</NavLink>
            <NavLink to="/me" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Profile</NavLink>
            <button type="button" className="topbar__link topbar__button topbar__logout" onClick={onLogout}>
              Logout
            </button>
          </>
        )}
      </nav>
    </header>
  );
}