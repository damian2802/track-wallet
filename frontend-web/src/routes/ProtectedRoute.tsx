import { Navigate, Outlet } from "react-router-dom";
import { useSession } from "../lib/auth-client";
import Spinner from "../shared/components/Spinner";

export default function ProtectedRoute() {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return <Spinner className="d-flex justify-content-center align-items-center vh-100" />;
  }

  if (!session?.user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
