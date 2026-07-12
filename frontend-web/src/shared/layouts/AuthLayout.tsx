import { Outlet } from "react-router-dom";

export default function AuthLayout() {
  return (
    <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light py-4">
      <div className="card shadow p-4" style={{ width: "100%", maxWidth: 420 }}>
        <div className="text-center mb-4">
          <h4 className="fw-bold">TrackWallet</h4>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
