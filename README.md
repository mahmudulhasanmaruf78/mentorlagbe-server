# MentorLagbe Server

Express + TypeScript + MongoDB + BetterAuth + JWT + Stripe backend for **MentorLagbe**.

## Setup
1. Copy `.env.example` to `.env` and fill in `MONGODB_URI`, `BETTER_AUTH_SECRET`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Seed sample tuitions:
   ```bash
   npm run seed
   ```
4. Run development server:
   ```bash
   npm run dev
   ```
