import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { useSignOut } from "../hooks/useSignOut";

export default function MainLayout() {
  const { handleSignOut } = useSignOut();

  return (
    <div className="d-flex min-vh-100">
      <Sidebar onSignOut={handleSignOut} />
      <main className="flex-grow-1 p-4 bg-light">
        <Outlet />
      </main>
    </div>
  );
}
