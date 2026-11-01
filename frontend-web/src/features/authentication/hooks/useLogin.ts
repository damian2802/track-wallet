import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginWithEmail, loginWithGoogle } from "../api/authApi";

export function useLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const result = await loginWithEmail(email, password);
      if (result.error) {
        setError(result.error.message ?? "Login failed");
      } else {
        navigate("/dashboard");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  // On success the browser is redirected to Google, so loading only ends on failure.
  const handleGoogleSignIn = async () => {
    setError("");
    setIsLoading(true);
    try {
      const result = await loginWithGoogle();
      if (result.error) {
        setError(result.error.message ?? "Google sign-in failed");
        setIsLoading(false);
      }
    } catch {
      setError("An unexpected error occurred");
      setIsLoading(false);
    }
  };

  return {
    email, setEmail,
    password, setPassword,
    error, isLoading,
    handleSubmit, handleGoogleSignIn,
  };
}
