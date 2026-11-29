import type { auth } from "../auth.js";

// requireAuth sets req.user to the better-auth session user, and answers 401
// itself when there's no session. Every /api route uses requireAuth (each
// endpoint has a 401 test), so controllers read req.user.id without a check.
// Only on a route without requireAuth would it be undefined.
declare global {
  namespace Express {
    interface Request {
      user: typeof auth.$Infer.Session.user;
    }
  }
}

export {};
