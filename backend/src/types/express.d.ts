import type { auth } from "../auth.js";

// requireAuth sets req.user to the better-auth session user.
declare global {
  namespace Express {
    interface Request {
      user?: typeof auth.$Infer.Session.user;
    }
  }
}

export {};
