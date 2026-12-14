import { Router, Request, Response } from "express";
import { ObjectId } from "mongodb";
import { getCollections } from "../config/db.js";
import {
  AuthenticatedRequest,
  verifyToken,
  verifyTutor,
  verifyAdmin,
} from "../middlewares/auth.middleware.js";

const router = Router();

// Public: 6 latest approved & active tuitions for Home page
router.get("/featured", async (_req: Request, res: Response): Promise<void> => {
  try {
    const { tuitions } = getCollections();
    const list = await tuitions
      .find({ approvalStatus: "approved", isActive: true })
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray();
    res.json({ tuitions: list });
  } catch (error) {
    console.error("Error fetching featured tuitions:", error);
    res.status(500).json({ message: "Failed to fetch featured tuitions" });
  }
});

// Tutor: Get own tuitions
router.get(
  "/my",
  verifyToken,
  verifyTutor,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { tuitions } = getCollections();
      const list = await tuitions
        .find({ tutorEmail: req.user!.email })
        .sort({ createdAt: -1 })
        .toArray();
      res.json({ tuitions: list });
    } catch (error) {
      console.error("Error fetching tutor tuitions:", error);
      res.status(500).json({ message: "Failed to fetch your tuitions" });
    }
  }
);

// Admin: Get all tuitions
router.get(
  "/admin/all",
  verifyToken,
  verifyAdmin,
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { tuitions } = getCollections();
      const list = await tuitions.find({}).sort({ createdAt: -1 }).toArray();
      res.json({ tuitions: list });
    } catch (error) {
      console.error("Error fetching all tuitions:", error);
      res.status(500).json({ message: "Failed to fetch all tuitions" });
    }
  }
);

// Public: Browse approved & active tuitions with server-side search, filter & pagination
router.get("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const { tuitions } = getCollections();
    const search = String(req.query.search || "").trim();
    const subject = String(req.query.subject || "").trim();
    const classLevel = String(req.query.classLevel || "").trim();
    const mode = String(req.query.mode || "").trim();
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const limit = Math.max(1, Math.min(50, parseInt(String(req.query.limit || "9"), 10) || 9));

    const query: Record<string, unknown> = {
      approvalStatus: "approved",
      isActive: true,
    };

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { subject: { $regex: search, $options: "i" } },
      ];
    }
    if (subject && subject !== "all") {
      query.subject = { $regex: `^${subject}$`, $options: "i" };
    }
    if (classLevel && classLevel !== "all") {
      query.classLevel = { $regex: `^${classLevel}$`, $options: "i" };
    }
    if (mode && mode !== "all") {
      query.mode = mode;
    }

    const total = await tuitions.countDocuments(query);
    const list = await tuitions
      .find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    res.json({
      tuitions: list,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    console.error("Error browsing tuitions:", error);
    res.status(500).json({ message: "Failed to fetch tuitions" });
  }
});

// Public: Single tuition details + tutor summary
router.get("/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    if (!ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid tuition ID" });
      return;
    }

    const { tuitions, users } = getCollections();
    const tuition = await tuitions.findOne({ _id: new ObjectId(id) });
    if (!tuition) {
      res.status(404).json({ message: "Tuition not found" });
      return;
    }

    const tutor = await users.findOne(
      { email: tuition.tutorEmail },
      { projection: { name: 1, email: 1, image: 1, bio: 1, plan: 1 } }
    );

    res.json({ tuition, tutor });
  } catch (error) {
    console.error("Error fetching tuition details:", error);
    res.status(500).json({ message: "Failed to fetch tuition details" });
  }
});

// Tutor: Create tuition (Free tutors max 2, Pro tutors unlimited)
router.post(
  "/",
  verifyToken,
  verifyTutor,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { tuitions } = getCollections();
      const user = req.user!;

      if (user.plan === "free") {
        const existingCount = await tuitions.countDocuments({
          tutorEmail: user.email,
        });
        if (existingCount >= 2) {
          res.status(403).json({
            message:
              "Free Plan tutors can post up to 2 tuitions. Upgrade to Pro for unlimited posts.",
          });
          return;
        }
      }

      const {
        title,
        subject,
        classLevel,
        mode,
        location,
        monthlyFee,
        daysPerWeek,
        bannerImage,
        description,
      } = req.body;

      if (!title || !subject || !classLevel || !mode || !monthlyFee) {
        res.status(400).json({ message: "Missing required tuition fields" });
        return;
      }

      const newTuition = {
        title: String(title).trim(),
        subject: String(subject).trim(),
        classLevel: String(classLevel).trim(),
        mode: mode === "Offline" ? ("Offline" as const) : ("Online" as const),
        location: String(location || "Online").trim(),
        monthlyFee: Number(monthlyFee),
        daysPerWeek: Number(daysPerWeek || 3),
        bannerImage: String(bannerImage || ""),
        description: String(description || "").trim(),
        tutorName: user.name,
        tutorEmail: user.email,
        approvalStatus: "pending" as const,
        isActive: true,
        createdAt: new Date(),
      };

      const result = await tuitions.insertOne(newTuition);
      res.status(201).json({
        message: "Tuition posted and pending admin approval",
        tuition: { ...newTuition, _id: result.insertedId },
      });
    } catch (error) {
      console.error("Error creating tuition:", error);
      res.status(500).json({ message: "Failed to create tuition" });
    }
  }
);

// Tutor: Update own tuition
router.patch(
  "/:id",
  verifyToken,
  verifyTutor,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      if (!ObjectId.isValid(id)) {
        res.status(400).json({ message: "Invalid tuition ID" });
        return;
      }

      const { tuitions } = getCollections();
      const existing = await tuitions.findOne({ _id: new ObjectId(id) });
      if (!existing) {
        res.status(404).json({ message: "Tuition not found" });
        return;
      }
      if (existing.tutorEmail !== req.user!.email) {
        res.status(403).json({ message: "Forbidden: Not your tuition post" });
        return;
      }

      const updates: Record<string, unknown> = {};
      const allowed = [
        "title",
        "subject",
        "classLevel",
        "mode",
        "location",
        "monthlyFee",
        "daysPerWeek",
        "bannerImage",
        "description",
      ];
      for (const key of allowed) {
        if (req.body[key] !== undefined) {
          updates[key] =
            key === "monthlyFee" || key === "daysPerWeek"
              ? Number(req.body[key])
              : req.body[key];
        }
      }

      await tuitions.updateOne({ _id: new ObjectId(id) }, { $set: updates });
      const updated = await tuitions.findOne({ _id: new ObjectId(id) });
      res.json({ message: "Tuition updated", tuition: updated });
    } catch (error) {
      console.error("Error updating tuition:", error);
      res.status(500).json({ message: "Failed to update tuition" });
    }
  }
);

// Tutor: Toggle Active / Closed status
router.patch(
  "/:id/status",
  verifyToken,
  verifyTutor,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      if (!ObjectId.isValid(id)) {
        res.status(400).json({ message: "Invalid tuition ID" });
        return;
      }

      const { tuitions } = getCollections();
      const existing = await tuitions.findOne({ _id: new ObjectId(id) });
      if (!existing) {
        res.status(404).json({ message: "Tuition not found" });
        return;
      }
      if (existing.tutorEmail !== req.user!.email) {
        res.status(403).json({ message: "Forbidden: Not your tuition post" });
        return;
      }

      const isActive =
        typeof req.body.isActive === "boolean"
          ? req.body.isActive
          : !existing.isActive;

      await tuitions.updateOne({ _id: new ObjectId(id) }, { $set: { isActive } });
      res.json({ message: "Tuition status updated", isActive });
    } catch (error) {
      console.error("Error toggling tuition status:", error);
      res.status(500).json({ message: "Failed to update tuition status" });
    }
  }
);

// Tutor: Delete own tuition
router.delete(
  "/:id",
  verifyToken,
  verifyTutor,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      if (!ObjectId.isValid(id)) {
        res.status(400).json({ message: "Invalid tuition ID" });
        return;
      }

      const { tuitions } = getCollections();
      const existing = await tuitions.findOne({ _id: new ObjectId(id) });
      if (!existing) {
        res.status(404).json({ message: "Tuition not found" });
        return;
      }
      if (existing.tutorEmail !== req.user!.email) {
        res.status(403).json({ message: "Forbidden: Not your tuition post" });
        return;
      }

      await tuitions.deleteOne({ _id: new ObjectId(id) });
      res.json({ message: "Tuition deleted" });
    } catch (error) {
      console.error("Error deleting tuition:", error);
      res.status(500).json({ message: "Failed to delete tuition" });
    }
  }
);

// Admin: Approve or Reject tuition
router.patch(
  "/:id/approval",
  verifyToken,
  verifyAdmin,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      if (!ObjectId.isValid(id)) {
        res.status(400).json({ message: "Invalid tuition ID" });
        return;
      }

      const { approvalStatus } = req.body;
      if (approvalStatus !== "approved" && approvalStatus !== "rejected") {
        res.status(400).json({ message: "Invalid approvalStatus" });
        return;
      }

      const { tuitions } = getCollections();
      const result = await tuitions.updateOne(
        { _id: new ObjectId(id) },
        { $set: { approvalStatus } }
      );
      if (result.matchedCount === 0) {
        res.status(404).json({ message: "Tuition not found" });
        return;
      }

      res.json({ message: `Tuition ${approvalStatus}`, approvalStatus });
    } catch (error) {
      console.error("Error moderating tuition:", error);
      res.status(500).json({ message: "Failed to update approval status" });
    }
  }
);

export default router;
