import { NavLink } from "react-router-dom";
import { signOut } from "../../lib/auth-client";

export default function Sidebar() {
  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/login";
  };

  return (
    <nav
      className="d-flex flex-column p-3 bg-dark text-white"
      style={{ width: "240px", minHeight: "100vh" }}
    >
      <h5 className="mb-4 fw-bold text-center">TrackWallet</h5>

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
        {/* Add more nav items here as you build features */}
      </ul>

      <hr className="text-secondary" />
      <button
        className="btn btn-outline-light btn-sm w-100"
        onClick={handleSignOut}
      >
        Sign Out
      </button>
    </nav>
  );
}
