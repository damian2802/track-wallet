import axios from "axios";

const API_ORIGIN =
  import.meta.env.VITE_API_URL ??
  import.meta.env.VITE_AUTH_URL ??
  "http://localhost:5000";

// Shared axios instance. `withCredentials` is required so the better-auth
// session cookie is sent with every request (backend `requireAuth`).
export const apiClient = axios.create({
  baseURL: `${API_ORIGIN}`,
  withCredentials: true,
});
