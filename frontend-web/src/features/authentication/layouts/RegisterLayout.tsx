import { useSession } from "../../../lib/auth-client";
import { Navigate } from "react-router-dom";
import Spinner from "../../../shared/components/Spinner";
import { useRegister } from "../hooks/useRegister";
import { RegisterForm } from "../components/RegisterForm";

export default function RegisterLayout() {
  const { data: session, isPending } = useSession();
  const register = useRegister();

  if (isPending) return <Spinner className="d-flex justify-content-center py-4" />;

  if (session?.user) return <Navigate to="/dashboard" replace />;

  return (
    <RegisterForm
      name={register.name}
      email={register.email}
      password={register.password}
      error={register.error}
      isLoading={register.isLoading}
      onNameChange={register.setName}
      onEmailChange={register.setEmail}
      onPasswordChange={register.setPassword}
      onSubmit={register.handleSubmit}
    />
  );
}
