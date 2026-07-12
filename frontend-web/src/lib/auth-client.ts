import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

// better-auth requires an ABSOLUTE baseURL. VITE_AUTH_URL may be absolute (dev,
// e.g. http://localhost/api/auth) or a same-origin relative path (prod, "/api/auth").
// Resolve the relative case against the current origin so it works behind any host
// (LAN IP, Tailscale MagicDNS, localhost) without baking the host in at build time.
const configuredAuthUrl = import.meta.env.VITE_AUTH_URL ?? "/api/auth";
const authBaseURL = /^https?:\/\//.test(configuredAuthUrl)
  ? configuredAuthUrl
  : `${window.location.origin}${configuredAuthUrl}`;

export const authClient = createAuthClient({
  baseURL: authBaseURL,
  plugins: [adminClient()],
});

export const { signIn, signOut, signUp, useSession } = authClient;
