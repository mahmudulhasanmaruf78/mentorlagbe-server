import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth } from "../config/auth.js";
import { getCollections } from "../config/db.js";

const router = Router();

// Issue a JWT token from a verified BetterAuth session
router.post("/jwt", async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user) {
      res.status(401).json({ message: "No active session found" });
      return;
    }

    const { users } = getCollections();
    const dbUser = await users.findOne({ email: session.user.email });

    const payload = {
      id: String(dbUser?._id || session.user.id),
      email: session.user.email,
      name: dbUser?.name || session.user.name,
      role: (dbUser?.role as "student" | "tutor" | "admin") || "student",
      plan: (dbUser?.plan as "free" | "pro") || "free",
    };

    const secret = process.env.JWT_SECRET || "dev_jwt_secret_change_me";
    const token = jwt.sign(payload, secret, { expiresIn: "7d" });

    res.json({ token, user: payload });
  } catch (error) {
    console.error("JWT issuance error:", error);
    res.status(500).json({ message: "Failed to issue JWT token" });
  }
});

export default router;
