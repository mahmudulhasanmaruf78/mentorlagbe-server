import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { getCollections } from "../config/db.js";

export interface JwtUserPayload {
  id: string;
  email: string;
  name: string;
  role: "student" | "tutor" | "admin";
  plan: "free" | "pro";
}

export interface AuthenticatedRequest extends Request {
  user?: JwtUserPayload;
}

export async function verifyToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ message: "Unauthorized: Missing or invalid token" });
      return;
    }

    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_SECRET || "dev_jwt_secret_change_me";
    const decoded = jwt.verify(token, secret) as JwtUserPayload;

    // Fetch latest role and plan from DB so role/plan updates take effect immediately
    const { users } = getCollections();
    const dbUser = await users.findOne({ email: decoded.email });
    if (!dbUser) {
      res.status(401).json({ message: "Unauthorized: User not found" });
      return;
    }

    req.user = {
      id: String(dbUser._id),
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role || "student",
      plan: dbUser.plan || "free",
    };

    next();
  } catch {
    res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
  }
}

export function verifyStudent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (req.user?.role !== "student") {
    res.status(403).json({ message: "Forbidden: Student access required" });
    return;
  }
  next();
}

export function verifyTutor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (req.user?.role !== "tutor") {
    res.status(403).json({ message: "Forbidden: Tutor access required" });
    return;
  }
  next();
}

export function verifyAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (req.user?.role !== "admin") {
    res.status(403).json({ message: "Forbidden: Admin access required" });
    return;
  }
  next();
}
