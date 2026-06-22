import { Link, NavLink, useLocation } from "react-router-dom";
import { clearAuth, getUserId } from "../../utils/storage";
import { useEffect, useState } from "react";
import { getMySessionsSummary } from "../../api/matchSessions.api";
import { MY_SESSIONS_POLL_INTERVAL_MS } from "../../constants/polling";
import "./TopBar.css";

export function TopBar() {
  const [userId, setUserIdState] = useState<number | null>(getUserId());
  const [mySessionsPendingCount, setMySessionsPendingCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const isLandingPage = location.pathname === "/";

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handler = () => {
      setMySessionsPendingCount(0);
      setUserIdState(getUserId());
    };
    window.addEventListener("auth-changed", handler);
    window.addEventListener("storage", handler);

    return () => {
      window.removeEventListener("auth-changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!userId) {
      return;
    }

    async function refreshMySessionsBadge() {
      try {
        const summary = await getMySessionsSummary();
        if (!cancelled) {
          setMySessionsPendingCount(summary.pending_count > 0 ? summary.pending_count : 0);
        }
      } catch {
        if (!cancelled) {
          setMySessionsPendingCount(0);
        }
      }
    }

    void refreshMySessionsBadge();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshMySessionsBadge();
      }
    }, MY_SESSIONS_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [userId]);

  function onLogout() {
    clearAuth();
    window.location.href = "/";
  }

  function renderLinks() {
    return !userId ? (
      !isLandingPage && (
        <>
          <NavLink to="/register" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Register</NavLink>
          <NavLink to="/login" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Login</NavLink>
        </>
      )
    ) : (
      <>
        <NavLink to="/matches" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Matches</NavLink>
        <NavLink to="/status" className={({ isActive }) => `topbar__link topbar__link--with-badge${isActive ? " topbar__link--active" : ""}`}>
          My Sessions
          {mySessionsPendingCount > 0 && (
            <span className="topbar__badge" aria-label={`${mySessionsPendingCount} pending My Sessions items`}>
              {mySessionsPendingCount > 99 ? "99+" : mySessionsPendingCount}
            </span>
          )}
        </NavLink>
        <NavLink to="/questionnaire" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>My Type</NavLink>
        <NavLink to="/chat" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Chat</NavLink>
        <NavLink to="/me" className={({ isActive }) => `topbar__link${isActive ? " topbar__link--active" : ""}`}>Profile</NavLink>
        <button type="button" className="topbar__link topbar__button topbar__logout" onClick={onLogout}>
          Logout
        </button>
      </>
    );
  }

  return (
    <>
      <header className="topbar">
        <Link to="/" className="topbar__brand">
          StudyMatch
        </Link>

        <nav className="topbar__nav topbar__nav--desktop">
          {renderLinks()}
        </nav>

        <button
          type="button"
          className="topbar__hamburger"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="topbar__hamburger-bar" />
          <span className="topbar__hamburger-bar" />
          <span className="topbar__hamburger-bar" />
        </button>
      </header>

      {menuOpen && (
        <>
          <div className="topbar__overlay" onClick={() => setMenuOpen(false)} />
          <nav className="topbar__nav--mobile" aria-label="Mobile navigation">
            {renderLinks()}
          </nav>
        </>
      )}
    </>
  );
}
