import { signOut } from "../../lib/auth-client";

export function useSignOut() {
  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/login";
  };

  return { handleSignOut };
}
