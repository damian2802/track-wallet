import { auth } from "../auth.js";

// Errors use { message } like every controller, so the frontends can show them.
const requireAuth = async (req: any, res: any, next: any) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session) return res.status(401).json({ message: "Please sign in again" });
    req.user = session.user;
    next();
  } catch (err: any) {
    console.error(`requireAuth: ${err?.message}`);
    res.status(500).json({ message: "Authentication check failed" });
  }
};

export default requireAuth;
