import { Outlet } from "react-router-dom";
import { TopBar } from "../components/common/TopBar";

export function MainLayout() {
  return (
    <div>
      <TopBar />
      <main style={{ maxWidth: 1000, margin: "0 auto", padding: 16 }}>
        <Outlet />
      </main>
    </div>
  );
}
