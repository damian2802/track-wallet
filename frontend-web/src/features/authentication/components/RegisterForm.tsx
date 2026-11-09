import React from "react";
import { Link } from "react-router-dom";
import FormInput from "../../../shared/components/FormInput";
import SubmitButton from "../../../shared/components/SubmitButton";

interface RegisterFormProps {
  name: string;
  email: string;
  password: string;
  error: string;
  isLoading: boolean;
  onNameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function RegisterForm({
  name, email, password, error, isLoading,
  onNameChange, onEmailChange, onPasswordChange, onSubmit,
}: RegisterFormProps) {
  return (
    <>
      <h4 className="text-center mb-1 fw-bold">Create Account</h4>
      <p className="text-center text-muted small mb-4">Start tracking your wallet</p>

      {error && (
        <div className="alert alert-danger py-2 small" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit}>
        <div className="mb-3">
          <FormInput
            id="name"
            label="Full name"
            type="text"
            placeholder="John Doe"
            value={name}
            onChange={onNameChange}
            disabled={isLoading}
            autoComplete="name"
          />
        </div>

        <div className="mb-3">
          <FormInput
            id="email"
            label="Email address"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={onEmailChange}
            disabled={isLoading}
            autoComplete="email"
          />
        </div>

        <div className="mb-3">
          <FormInput
            id="password"
            label="Password"
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={onPasswordChange}
            disabled={isLoading}
            autoComplete="new-password"
          />
        </div>

        <SubmitButton label="Create Account" loadingLabel="Creating account..." isLoading={isLoading} className="w-100" />
      </form>

      <p className="text-center text-muted small mt-3 mb-0">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </>
  );
}
