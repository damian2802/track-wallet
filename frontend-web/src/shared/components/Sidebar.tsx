import { NavLink } from "react-router-dom";
import "../styles/Sidebar.css";

interface SidebarProps {
  onSignOut: () => void;
}

export default function Sidebar({ onSignOut }: SidebarProps) {
  return (
    <nav className="sidebar d-flex flex-column p-3 bg-dark text-white">
      <div className="d-flex align-items-center justify-content-center gap-2 mb-4">
        <img src="/logo-mark.png" alt="" className="sidebar__logo" />
        <h5 className="mb-0 fw-bold">TrackWallet</h5>
      </div>

      <ul className="nav nav-pills flex-column mb-auto gap-1">
        <li className="nav-item">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `nav-link text-white ${isActive ? "active bg-primary" : ""}`
            }
          >
            Dashboard
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink
            to="/transactions"
            className={({ isActive }) =>
              `nav-link text-white ${isActive ? "active bg-primary" : ""}`
            }
          >
            Transactions
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink
            to="/categories"
            className={({ isActive }) =>
              `nav-link text-white ${isActive ? "active bg-primary" : ""}`
            }
          >
            Categories
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink
            to="/vehicles"
            className={({ isActive }) =>
              `nav-link text-white ${isActive ? "active bg-primary" : ""}`
            }
          >
            Vehicles
          </NavLink>
        </li>
        {/* Add more nav items here as you build features */}
      </ul>

      <hr className="text-secondary" />
      <button
        className="btn btn-outline-light btn-sm w-100"
        onClick={onSignOut}
      >
        Sign Out
      </button>
    </nav>
  );
}
