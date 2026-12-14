import { Router, Response } from "express";
import { ObjectId } from "mongodb";
import { getCollections } from "../config/db.js";
import {
  AuthenticatedRequest,
  verifyToken,
  verifyStudent,
  verifyTutor,
} from "../middlewares/auth.middleware.js";

const router = Router();

// Student: Apply for a tuition (prevent duplicates)
router.post(
  "/",
  verifyToken,
  verifyStudent,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { tuitionId, studentPhone, preferredSchedule, studentNote } = req.body;
      if (!tuitionId || !ObjectId.isValid(String(tuitionId))) {
        res.status(400).json({ message: "Valid tuitionId is required" });
        return;
      }
      if (!studentPhone || !preferredSchedule) {
        res.status(400).json({
          message: "Phone number and preferred schedule are required",
        });
        return;
      }

      const { tuitions, applications } = getCollections();
      const tuition = await tuitions.findOne({
        _id: new ObjectId(String(tuitionId)),
      });
      if (!tuition || tuition.approvalStatus !== "approved" || !tuition.isActive) {
        res.status(404).json({ message: "Tuition is not available" });
        return;
      }

      const duplicate = await applications.findOne({
        tuitionId: String(tuitionId),
        studentEmail: req.user!.email,
      });
      if (duplicate) {
        res.status(409).json({
          message: "You have already applied to this tuition",
        });
        return;
      }

      const newApp = {
        tuitionId: String(tuitionId),
        tuitionTitle: tuition.title,
        subject: tuition.subject,
        monthlyFee: tuition.monthlyFee,
        tutorEmail: tuition.tutorEmail,
        studentName: req.user!.name,
        studentEmail: req.user!.email,
        studentPhone: String(studentPhone).trim(),
        preferredSchedule: String(preferredSchedule).trim(),
        studentNote: String(studentNote || "").trim(),
        status: "pending" as const,
        appliedAt: new Date(),
      };

      const result = await applications.insertOne(newApp);
      res.status(201).json({
        message: "Application submitted successfully",
        application: { ...newApp, _id: result.insertedId },
      });
    } catch (error) {
      console.error("Error submitting application:", error);
      res.status(500).json({ message: "Failed to submit application" });
    }
  }
);

// Student: View own applications
router.get(
  "/my",
  verifyToken,
  verifyStudent,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { applications } = getCollections();
      const list = await applications
        .find({ studentEmail: req.user!.email })
        .sort({ appliedAt: -1 })
        .toArray();
      res.json({ applications: list });
    } catch (error) {
      console.error("Error fetching student applications:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  }
);

// Student: Cancel/Delete a pending application
router.delete(
  "/:id",
  verifyToken,
  verifyStudent,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      if (!ObjectId.isValid(id)) {
        res.status(400).json({ message: "Invalid application ID" });
        return;
      }

      const { applications } = getCollections();
      const app = await applications.findOne({ _id: new ObjectId(id) });
      if (!app) {
        res.status(404).json({ message: "Application not found" });
        return;
      }
      if (app.studentEmail !== req.user!.email) {
        res.status(403).json({ message: "Forbidden: Not your application" });
        return;
      }
      if (app.status !== "pending") {
        res.status(400).json({
          message: "Only pending applications can be cancelled",
        });
        return;
      }

      await applications.deleteOne({ _id: new ObjectId(id) });
      res.json({ message: "Application cancelled" });
    } catch (error) {
      console.error("Error cancelling application:", error);
      res.status(500).json({ message: "Failed to cancel application" });
    }
  }
);

// Tutor: View applicants for tutor's tuitions
router.get(
  "/tutor",
  verifyToken,
  verifyTutor,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { applications } = getCollections();
      const list = await applications
        .find({ tutorEmail: req.user!.email })
        .sort({ appliedAt: -1 })
        .toArray();
      res.json({ applications: list });
    } catch (error) {
      console.error("Error fetching tutor applicants:", error);
      res.status(500).json({ message: "Failed to fetch applicants" });
    }
  }
);

// Tutor: Accept or Reject an application
router.patch(
  "/:id/status",
  verifyToken,
  verifyTutor,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      if (!ObjectId.isValid(id)) {
        res.status(400).json({ message: "Invalid application ID" });
        return;
      }

      const { status } = req.body;
      if (status !== "accepted" && status !== "rejected") {
        res.status(400).json({ message: "Invalid status" });
        return;
      }

      const { applications } = getCollections();
      const app = await applications.findOne({ _id: new ObjectId(id) });
      if (!app) {
        res.status(404).json({ message: "Application not found" });
        return;
      }
      if (app.tutorEmail !== req.user!.email) {
        res.status(403).json({ message: "Forbidden: Not your tuition applicant" });
        return;
      }

      await applications.updateOne({ _id: new ObjectId(id) }, { $set: { status } });
      res.json({ message: `Application ${status}`, status });
    } catch (error) {
      console.error("Error updating application status:", error);
      res.status(500).json({ message: "Failed to update application status" });
    }
  }
);

export default router;
