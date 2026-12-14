import { MongoClient, Db } from "mongodb";
import dns from "dns";
import dotenv from "dotenv";

dotenv.config();

// Ensure SRV DNS lookups succeed on local networks where the default DNS refuses SRV queries
if (!process.env.VERCEL) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

let client: MongoClient | null = null;
let dbInstance: Db | null = null;

export interface UserDoc {
  _id?: unknown;
  name: string;
  email: string;
  image?: string;
  role: "student" | "tutor" | "admin";
  phone?: string;
  bio?: string;
  plan: "free" | "pro";
  bookmarks?: string[];
  createdAt: Date;
}

export interface TuitionDoc {
  _id?: unknown;
  title: string;
  subject: string;
  classLevel: string;
  mode: "Online" | "Offline";
  location: string;
  monthlyFee: number;
  daysPerWeek: number;
  bannerImage: string;
  description: string;
  tutorName: string;
  tutorEmail: string;
  approvalStatus: "pending" | "approved" | "rejected";
  isActive: boolean;
  createdAt: Date;
}

export interface ApplicationDoc {
  _id?: unknown;
  tuitionId: string;
  tuitionTitle: string;
  subject: string;
  monthlyFee: number;
  tutorEmail: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  preferredSchedule: string;
  studentNote: string;
  status: "pending" | "accepted" | "rejected";
  appliedAt: Date;
}

export interface PaymentDoc {
  _id?: unknown;
  userEmail: string;
  userName: string;
  userRole: "student" | "tutor" | "admin";
  planName: string;
  amount: number;
  currency: string;
  transactionId: string;
  stripeSessionId: string;
  paymentStatus: "paid";
  paidAt: Date;
}

export async function connectDB(): Promise<Db> {
  if (dbInstance) return dbInstance;
  const uri = process.env.MONGODB_URI || (process.env.VERCEL ? "" : "mongodb://localhost:27017/mentorlagbe");
  if (!uri) {
    throw new Error("MONGODB_URI is not set in Vercel environment variables");
  }
  if (!client) {
    client = new MongoClient(uri);
  }
  await client.connect();
  dbInstance = client.db();
  console.log("Connected to MongoDB:", dbInstance.databaseName);
  return dbInstance;
}

export function getDB(): Db {
  if (!dbInstance) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return dbInstance;
}

export function getCollections() {
  const db = getDB();
  return {
    users: db.collection<UserDoc>("users"),
    tuitions: db.collection<TuitionDoc>("tuitions"),
    applications: db.collection<ApplicationDoc>("applications"),
    payments: db.collection<PaymentDoc>("payments"),
  };
}

export { client };
