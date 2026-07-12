import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { registerWithEmail } from "../api/authApi";

export function useRegister() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const result = await registerWithEmail(name, email, password);
      if (result.error) {
        setError(result.error.message ?? "Registration failed");
      } else {
        navigate("/dashboard");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    name, setName,
    email, setEmail,
    password, setPassword,
    error, isLoading,
    handleSubmit,
  };
}
