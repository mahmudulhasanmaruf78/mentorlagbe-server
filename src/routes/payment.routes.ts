import { Router, Request, Response } from "express";
import Stripe from "stripe";
import { getCollections } from "../config/db.js";
import {
  AuthenticatedRequest,
  verifyToken,
  verifyAdmin,
} from "../middlewares/auth.middleware.js";

const router = Router();

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.includes("your_secret_key")) {
    throw new Error("STRIPE_SECRET_KEY is not configured in server/.env");
  }
  return new Stripe(key);
}

async function recordProUpgrade(session: Stripe.Checkout.Session) {
  const userEmail = session.metadata?.userEmail || session.customer_email;
  const userName = session.metadata?.userName || "User";
  const userRole = (session.metadata?.userRole || "student") as
    | "student"
    | "tutor"
    | "admin";
  const planName = session.metadata?.planName || "Pro Plan";

  if (!userEmail) return;

  const { users, payments } = getCollections();

  // Idempotency: avoid duplicate payment records
  const existing = await payments.findOne({ stripeSessionId: session.id });
  if (!existing) {
    await payments.insertOne({
      userEmail,
      userName,
      userRole,
      planName,
      amount: (session.amount_total || 0) / 100,
      currency: (session.currency || "usd").toUpperCase(),
      transactionId:
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.id,
      stripeSessionId: session.id,
      paymentStatus: "paid",
      paidAt: new Date(),
    });
  }

  await users.updateOne({ email: userEmail }, { $set: { plan: "pro" } });
}

// Create Stripe Checkout Session (Pro Tutor $15 or Pro Student $10)
router.post(
  "/create-checkout-session",
  verifyToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const stripe = getStripe();
      const user = req.user!;

      if (user.plan === "pro") {
        res.status(400).json({ message: "You are already on the Pro Plan" });
        return;
      }

      const isTutor = user.role === "tutor";
      const amountCents = isTutor ? 1500 : 1000;
      const planName = isTutor ? "Pro Tutor Plan" : "Pro Student Plan";
      const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: user.email,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: planName,
                description: isTutor
                  ? "Unlimited tuition posts & verified tutor badge"
                  : "Priority booking & unlimited tuition bookmarks",
              },
              unit_amount: amountCents,
            },
            quantity: 1,
          },
        ],
        metadata: {
          userEmail: user.email,
          userName: user.name,
          userRole: user.role,
          planName,
        },
        success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${clientUrl}/payment/cancel`,
      });

      res.json({ url: session.url, sessionId: session.id });
    } catch (error) {
      console.error("Stripe checkout session error:", error);
      res.status(500).json({
        message:
          error instanceof Error
            ? error.message
            : "Failed to create Stripe checkout session",
      });
    }
  }
);

// Stripe Webhook Handler (mounted with express.raw in index.ts)
export async function stripeWebhookHandler(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const stripe = getStripe();
    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!sig || !webhookSecret) {
      res.status(400).send("Missing stripe-signature or STRIPE_WEBHOOK_SECRET");
      return;
    }

    const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status === "paid") {
        await recordProUpgrade(session);
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook error:", error);
    res.status(400).send("Webhook Error");
  }
}

// Verify checkout session on /payment/success
router.get(
  "/verify-session",
  verifyToken,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const sessionId = String(req.query.session_id || "");
      if (!sessionId) {
        res.status(400).json({ message: "session_id is required" });
        return;
      }

      const stripe = getStripe();
      const session = await stripe.checkout.sessions.retrieve(sessionId);

      if (session.payment_status === "paid") {
        await recordProUpgrade(session);
        res.json({ verified: true, plan: "pro" });
        return;
      }

      res.status(400).json({ verified: false, message: "Payment not completed" });
    } catch (error) {
      console.error("Verify session error:", error);
      res.status(500).json({ message: "Failed to verify payment session" });
    }
  }
);

// Admin: Get all payment transactions
router.get(
  "/",
  verifyToken,
  verifyAdmin,
  async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { payments } = getCollections();
      const list = await payments.find({}).sort({ paidAt: -1 }).toArray();
      const totalRevenue = list.reduce((sum, p) => sum + (p.amount || 0), 0);
      res.json({ payments: list, totalRevenue });
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  }
);

export default router;
