import { useSession } from "../../../lib/auth-client";
import { Navigate } from "react-router-dom";
import Spinner from "../../../shared/components/Spinner";
import { useLogin } from "../hooks/useLogin";
import { LoginForm } from "../components/LoginForm";

export default function LoginLayout() {
  const { data: session, isPending } = useSession();
  const login = useLogin();

  if (isPending) return <Spinner className="d-flex justify-content-center py-4" />;

  if (session?.user) return <Navigate to="/dashboard" replace />;

  return (
    <LoginForm
      email={login.email}
      password={login.password}
      error={login.error}
      isLoading={login.isLoading}
      onEmailChange={login.setEmail}
      onPasswordChange={login.setPassword}
      onSubmit={login.handleSubmit}
      onGoogleSignIn={login.handleGoogleSignIn}
    />
  );
}
