// frontend-web/src/lib/api.ts
import axios from "axios";

// Same-origin: nginx proxies /api/* to the backend, so relative URLs work
// in dev and prod. withCredentials sends the better-auth session cookie.
const api = axios.create({ withCredentials: true });

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) window.location.href = "/login";
    return Promise.reject(err);
  }
);

export default api;
