import { useSession } from "../../../lib/auth-client";
import { Navigate } from "react-router-dom";
import { useRegister } from "../hooks/useRegister";
import { RegisterForm } from "../components/RegisterForm";

export default function RegisterPage() {
  const { data: session, isPending } = useSession();
  const register = useRegister();

  if (isPending) {
    return (
      <div className="d-flex justify-content-center py-4">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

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
