import { NavLink } from "react-router-dom";
import "../styles/Sidebar.css";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/transactions", label: "Transactions" },
  { to: "/recurring", label: "Recurring" },
  { to: "/categories", label: "Categories" },
  { to: "/vehicles", label: "Vehicles" },
  { to: "/accounts", label: "Accounts" },
];

interface SidebarProps {
  /** Small screens only: the sidebar is slid in over the page. */
  isOpen: boolean;
  /** Called when a link is picked, so the small-screen menu can close. */
  onNavigate: () => void;
  onSignOut: () => void;
}

export default function Sidebar({ isOpen, onNavigate, onSignOut }: SidebarProps) {
  return (
    <nav className={`sidebar d-flex flex-column p-3 bg-dark text-white ${isOpen ? "sidebar--open" : ""}`}>
      <div className="d-flex align-items-center justify-content-center gap-2 mb-4">
        <img src="/logo-mark.png" alt="" className="sidebar__logo" />
        <h5 className="mb-0 fw-bold">TrackWallet</h5>
      </div>

      <ul className="nav nav-pills flex-column mb-auto gap-1">
        {NAV_ITEMS.map((item) => (
          <li key={item.to} className="nav-item">
            <NavLink
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) => `nav-link text-white ${isActive ? "active bg-primary" : ""}`}
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>

      <hr className="text-secondary" />
      <button className="btn btn-outline-light btn-sm w-100" onClick={onSignOut}>
        Sign Out
      </button>
    </nav>
  );
}
