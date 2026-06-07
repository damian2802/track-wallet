import React from "react";
import { Link } from "react-router-dom";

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
          <label htmlFor="name" className="form-label">Full name</label>
          <input
            id="name"
            type="text"
            className="form-control"
            placeholder="John Doe"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            required
            disabled={isLoading}
            autoComplete="name"
          />
        </div>

        <div className="mb-3">
          <label htmlFor="email" className="form-label">Email address</label>
          <input
            id="email"
            type="email"
            className="form-control"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            required
            disabled={isLoading}
            autoComplete="email"
          />
        </div>

        <div className="mb-3">
          <label htmlFor="password" className="form-label">Password</label>
          <input
            id="password"
            type="password"
            className="form-control"
            placeholder="Create a password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            required
            disabled={isLoading}
            autoComplete="new-password"
          />
        </div>

        <button type="submit" className="btn btn-primary w-100" disabled={isLoading}>
          {isLoading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" />
              Creating account...
            </>
          ) : (
            "Create Account"
          )}
        </button>
      </form>

      <p className="text-center text-muted small mt-3 mb-0">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </>
  );
}
