import { Outlet, useLocation } from "react-router-dom";
import { TopBar } from "../components/common/TopBar";
import { AccessibilityMenu } from "../components/common/AccessibilityMenu";

export function MainLayout() {
  const location = useLocation();
  const isLanding = location.pathname === "/";

  return (
    <div>
      <TopBar />
      <AccessibilityMenu />

      <main
        style={
          isLanding
            ? undefined
            : { maxWidth: 1000, margin: "0 auto", padding: 16 }
        }
      >
        <div key={location.key} className="page-transition">
          <Outlet />
        </div>
      </main>
    </div>
  );
}