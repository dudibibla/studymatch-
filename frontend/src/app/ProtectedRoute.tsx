import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { getUserId } from "../utils/storage";

/**
 * Gate for authenticated-only pages. Redirects unauthenticated visitors to
 * /login?next=<path> so they return to where they were headed after signing in.
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const userId = getUserId();

  if (!userId) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  return <>{children}</>;
}
