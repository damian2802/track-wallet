import { auth } from "../auth.js";

const requireAuth = async (req: any, res: any, next: any) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session) return res.status(401).json({ error: "Unauthorized" });
    req.user = session.user;
    next();
  } catch {
    res.status(500).json({ error: "Authentication check failed" });
  }
};

export default requireAuth;
