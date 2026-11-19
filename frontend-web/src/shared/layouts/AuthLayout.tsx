import { Outlet } from "react-router-dom";
import "../styles/AuthLayout.css";

export default function AuthLayout() {
  return (
    <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light py-4">
      <div className="auth-layout__card card shadow p-4">
        <div className="text-center mb-4">
          <img src="/logo.png" alt="TrackWallet" className="auth-layout__logo" />
        </div>
        <Outlet />
      </div>
    </div>
  );
}
