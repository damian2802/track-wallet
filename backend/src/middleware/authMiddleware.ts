import { NextFunction, Request, Response } from "express";
import { auth } from "../auth.js";
import { errorMessage } from "../utils/httpError.js";

// Errors use { message } like every controller, so the frontends can show them.
const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session) return res.status(401).json({ message: "Please sign in again" });
    req.user = session.user;
    next();
  } catch (err) {
    console.error(`requireAuth: ${errorMessage(err)}`);
    res.status(500).json({ message: "Authentication check failed" });
  }
};

export default requireAuth;
