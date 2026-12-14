import { Router, Response } from "express";
import { ObjectId } from "mongodb";
import { getCollections } from "../config/db.js";
import {
  AuthenticatedRequest,
  verifyToken,
  verifyStudent,
  verifyAdmin,
} from "../middlewares/auth.middleware.js";

const router = Router();

// Authenticated: Get own profile
router.get(
  "/me",
  verifyToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { users } = getCollections();
      const user = await users.findOne(
        { email: req.user!.email },
        { projection: { password: 0 } }
      );
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      res.json({ user });
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  }
);

// Authenticated: Update own profile
router.patch(
  "/profile",
  verifyToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { name, phone, bio, image } = req.body;
      const updates: Record<string, unknown> = {};
      if (name !== undefined) updates.name = String(name).trim();
      if (phone !== undefined) updates.phone = String(phone).trim();
      if (bio !== undefined) updates.bio = String(bio).trim();
      if (image !== undefined) updates.image = String(image).trim();

      const { users } = getCollections();
      await users.updateOne({ email: req.user!.email }, { $set: updates });
      const updated = await users.findOne(
        { email: req.user!.email },
        { projection: { password: 0 } }
      );
      res.json({ message: "Profile updated", user: updated });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  }
);

// Student: Toggle tuition bookmark (Free: max 5, Pro: unlimited)
router.post(
  "/bookmarks/:tuitionId",
  verifyToken,
  verifyStudent,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const tuitionId = String(req.params.tuitionId);
      const { users } = getCollections();
      const user = await users.findOne({ email: req.user!.email });
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      const bookmarks = user.bookmarks || [];
      const exists = bookmarks.includes(tuitionId);

      if (!exists && req.user!.plan === "free" && bookmarks.length >= 5) {
        res.status(403).json({
          message:
            "Free Plan students can bookmark up to 5 tuitions. Upgrade to Pro for unlimited bookmarks.",
        });
        return;
      }

      const updatedBookmarks = exists
        ? bookmarks.filter((id) => id !== tuitionId)
        : [...bookmarks, tuitionId];

      await users.updateOne(
        { email: req.user!.email },
        { $set: { bookmarks: updatedBookmarks } }
      );

      res.json({
        message: exists ? "Removed from bookmarks" : "Added to bookmarks",
        bookmarks: updatedBookmarks,
      });
    } catch (error) {
      console.error("Error toggling bookmark:", error);
      res.status(500).json({ message: "Failed to update bookmarks" });
    }
  }
);

// Admin: Get all users
router.get(
  "/",
  verifyToken,
  verifyAdmin,
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { users } = getCollections();
      const list = await users
        .find({}, { projection: { password: 0 } })
        .sort({ createdAt: -1 })
        .toArray();
      res.json({ users: list });
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  }
);

// Admin: Update user role
router.patch(
  "/:id/role",
  verifyToken,
  verifyAdmin,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      const { role } = req.body;
      if (!["student", "tutor", "admin"].includes(role)) {
        res.status(400).json({ message: "Invalid role" });
        return;
      }

      const { users } = getCollections();
      const filter = ObjectId.isValid(id)
        ? { _id: new ObjectId(id) }
        : { _id: id };

      const result = await users.updateOne(filter as Record<string, unknown>, {
        $set: { role },
      });
      if (result.matchedCount === 0) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      res.json({ message: "User role updated", role });
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  }
);

export default router;
