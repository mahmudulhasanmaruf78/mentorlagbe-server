import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { toNodeHandler } from "better-auth/node";
import { connectDB } from "./config/db.js";
import { getAuth } from "./config/auth.js";
import authRoutes from "./routes/auth.routes.js";
import tuitionRoutes from "./routes/tuition.routes.js";
import applicationRoutes from "./routes/application.routes.js";
import userRoutes from "./routes/user.routes.js";
import paymentRoutes, {
  stripeWebhookHandler,
} from "./routes/payment.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

app.use(
  cors({
    origin: [CLIENT_URL, "http://localhost:3000"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "MentorLagbe API" });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "MentorLagbe API",
    hasMongoUri: Boolean(process.env.MONGODB_URI),
    mongoUriLength: process.env.MONGODB_URI?.length || 0,
    envKeys: Object.keys(process.env).filter(
      (k) =>
        k.includes("MONGO") ||
        k.includes("STRIPE") ||
        k.includes("BETTER") ||
        k.includes("JWT") ||
        k.includes("CLIENT")
    ),
  });
});

// Ensure MongoDB is connected on every request (serverless-safe)
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// Stripe webhook MUST receive raw body before express.json()
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhookHandler
);

app.use(express.json());

// Custom JWT endpoint & BetterAuth handler
app.use("/api/auth", authRoutes);
app.all("/api/auth/*splat", (req, res) => {
  const auth = getAuth();
  return toNodeHandler(auth)(req, res);
});

// Application API routes
app.use("/api/tuitions", tuitionRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/payments", paymentRoutes);

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("Unhandled server error:", err);
    res.status(500).json({ message: err.message || "Internal Server Error" });
  }
);

if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`MentorLagbe server running on http://localhost:${PORT}`);
      });
    })
    .catch((error) => {
      console.error("Failed to start server:", error);
      process.exit(1);
    });
}

export default app;
