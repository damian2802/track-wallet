import { signIn, signUp } from "../../../lib/auth-client";

export const loginWithEmail = (email: string, password: string) =>
  signIn.email({ email, password });

export const loginWithGoogle = () =>
  signIn.social({ provider: "google", callbackURL: "/dashboard" });

export const registerWithEmail = (name: string, email: string, password: string) =>
  signUp.email({ name, email, password });
