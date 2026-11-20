import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import TopBar from "../components/TopBar";
import { useSidebarMenu } from "../hooks/useSidebarMenu";
import { useSignOut } from "../hooks/useSignOut";
import "../styles/MainLayout.css";

// Sidebar + page. Below md (768px) the sidebar hides behind a top bar menu button.
export default function MainLayout() {
  const { handleSignOut } = useSignOut();
  const menu = useSidebarMenu();

  return (
    <div className="d-md-flex min-vh-100">
      <TopBar onOpenMenu={() => menu.setIsOpen(true)} />
      <Sidebar isOpen={menu.isOpen} onNavigate={() => menu.setIsOpen(false)} onSignOut={handleSignOut} />
      {menu.isOpen && <div className="sidebar__backdrop d-md-none" onClick={() => menu.setIsOpen(false)} />}
      <main className="main-layout__main flex-grow-1 p-3 p-md-4 bg-light">
        <Outlet />
      </main>
    </div>
  );
}
