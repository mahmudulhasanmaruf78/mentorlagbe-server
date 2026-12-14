import dotenv from "dotenv";
import { connectDB, getCollections, client } from "../config/db.js";

dotenv.config();

async function seed() {
  await connectDB();
  const { tuitions, applications } = getCollections();

  const existingTuitions = await tuitions.countDocuments();
  if (existingTuitions > 0) {
    console.log("Tuitions already seeded. Skipping.");
    await client?.close();
    return;
  }

  const now = new Date();
  const sampleTuitions = [
    {
      title: "HSC Higher Math & Calculus Intensive Batch",
      subject: "Math",
      classLevel: "HSC",
      mode: "Online" as const,
      location: "Zoom / Google Meet",
      monthlyFee: 2500,
      daysPerWeek: 4,
      bannerImage:
        "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&q=80",
      description:
        "Structured HSC Higher Mathematics batch covering Calculus, Vectors, and Matrices with weekly mock exams and solved sheet PDFs.",
      tutorName: "Rafiqul Islam",
      tutorEmail: "rafiq.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 12),
    },
    {
      title: "SSC Physics Concept & Board Question Mastery",
      subject: "Physics",
      classLevel: "SSC",
      mode: "Offline" as const,
      location: "Dhanmondi, Dhaka",
      monthlyFee: 3000,
      daysPerWeek: 3,
      bannerImage:
        "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?w=800&q=80",
      description:
        "Small-group offline Physics mentorship focusing on Mechanics, Optics, and Electricity with creative question solving.",
      tutorName: "Nusrat Jahan",
      tutorEmail: "nusrat.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 11),
    },
    {
      title: "Full-Stack TypeScript & Next.js 1-on-1 Mentorship",
      subject: "Programming",
      classLevel: "University",
      mode: "Online" as const,
      location: "Discord / Google Meet",
      monthlyFee: 6000,
      daysPerWeek: 3,
      bannerImage:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&q=80",
      description:
        "Hands-on mentorship covering React, Next.js App Router, Express, MongoDB, and real-world project code reviews.",
      tutorName: "Tanvir Ahmed",
      tutorEmail: "tanvir.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 10),
    },
    {
      title: "IELTS Academic Band 7.5+ Speaking & Writing Lab",
      subject: "IELTS",
      classLevel: "Adult / IELTS",
      mode: "Online" as const,
      location: "Zoom",
      monthlyFee: 4500,
      daysPerWeek: 3,
      bannerImage:
        "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&q=80",
      description:
        "Targeted IELTS Academic preparation with weekly 1-on-1 speaking mock interviews and detailed Task 1 & Task 2 essay feedback.",
      tutorName: "Farhana Karim",
      tutorEmail: "farhana.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 9),
    },
    {
      title: "O-Level Chemistry Organic & Stoichiometry Batch",
      subject: "Chemistry",
      classLevel: "O-Level",
      mode: "Offline" as const,
      location: "Uttara Sector 7, Dhaka",
      monthlyFee: 4000,
      daysPerWeek: 3,
      bannerImage:
        "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&q=80",
      description:
        "Cambridge O-Level Chemistry past paper practice, mole calculations, and organic reaction mechanisms.",
      tutorName: "Mahmudul Hasan",
      tutorEmail: "mahmud.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 8),
    },
    {
      title: "Class 9-10 General Math & Geometry Foundation",
      subject: "Math",
      classLevel: "SSC",
      mode: "Online" as const,
      location: "Google Meet",
      monthlyFee: 1800,
      daysPerWeek: 4,
      bannerImage:
        "https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&q=80",
      description:
        "Step-by-step algebra, trigonometry, and geometry coaching for Class 9 and 10 students.",
      tutorName: "Rafiqul Islam",
      tutorEmail: "rafiq.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 7),
    },
    {
      title: "Python & Data Structures for Beginners",
      subject: "Programming",
      classLevel: "HSC",
      mode: "Online" as const,
      location: "Zoom",
      monthlyFee: 3200,
      daysPerWeek: 3,
      bannerImage:
        "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&q=80",
      description:
        "Learn Python fundamentals, problem solving, arrays, recursion, and competitive programming basics.",
      tutorName: "Tanvir Ahmed",
      tutorEmail: "tanvir.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 6),
    },
    {
      title: "HSC Biology Genetics & Human Physiology",
      subject: "Biology",
      classLevel: "HSC",
      mode: "Offline" as const,
      location: "Mirpur 10, Dhaka",
      monthlyFee: 2800,
      daysPerWeek: 3,
      bannerImage:
        "https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=800&q=80",
      description:
        "Visual diagrams, medical admission prep, and HSC board MCQ + CQ mastery.",
      tutorName: "Sadia Afrin",
      tutorEmail: "sadia.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 5),
    },
    {
      title: "A-Level Physics Waves & Quantum Mechanics",
      subject: "Physics",
      classLevel: "A-Level",
      mode: "Online" as const,
      location: "Microsoft Teams",
      monthlyFee: 5500,
      daysPerWeek: 3,
      bannerImage:
        "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80",
      description:
        "Edexcel & Cambridge A-Level Physics paper-by-paper coaching with past paper drills.",
      tutorName: "Nusrat Jahan",
      tutorEmail: "nusrat.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 4),
    },
    {
      title: "English Grammar & Academic Writing Workshop",
      subject: "English",
      classLevel: "SSC",
      mode: "Offline" as const,
      location: "Banani, Dhaka",
      monthlyFee: 2600,
      daysPerWeek: 3,
      bannerImage:
        "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&q=80",
      description:
        "Build strong grammar, vocabulary, comprehension, and essay writing skills.",
      tutorName: "Farhana Karim",
      tutorEmail: "farhana.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 3),
    },
    {
      title: "HSC ICT & C Programming Complete Course",
      subject: "Programming",
      classLevel: "HSC",
      mode: "Online" as const,
      location: "Google Meet",
      monthlyFee: 2000,
      daysPerWeek: 3,
      bannerImage:
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80",
      description:
        "Complete HSC ICT syllabus including Number Systems, Logic Gates, HTML, C Programming, and SQL.",
      tutorName: "Tanvir Ahmed",
      tutorEmail: "tanvir.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2),
    },
    {
      title: "IELTS General Training Crash Course",
      subject: "IELTS",
      classLevel: "Adult / IELTS",
      mode: "Online" as const,
      location: "Zoom",
      monthlyFee: 4000,
      daysPerWeek: 4,
      bannerImage:
        "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&q=80",
      description:
        "Fast-track 4-week IELTS General Training preparation with full mock tests.",
      tutorName: "Farhana Karim",
      tutorEmail: "farhana.tutor@mentorlagbe.com",
      approvalStatus: "approved" as const,
      isActive: true,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 1),
    },
  ];

  const inserted = await tuitions.insertMany(sampleTuitions);
  const firstTuitionId = String(inserted.insertedIds[0]);

  await applications.insertOne({
    tuitionId: firstTuitionId,
    tuitionTitle: sampleTuitions[0].title,
    subject: sampleTuitions[0].subject,
    monthlyFee: sampleTuitions[0].monthlyFee,
    tutorEmail: sampleTuitions[0].tutorEmail,
    studentName: "Ayesha Siddika",
    studentEmail: "ayesha.student@mentorlagbe.com",
    studentPhone: "01700000001",
    preferredSchedule: "Evening 7:00 PM - 8:30 PM",
    studentNote: "Looking to strengthen Calculus before HSC test exams.",
    status: "pending",
    appliedAt: new Date(),
  });

  console.log(`Seeded ${sampleTuitions.length} tuitions and sample application.`);
  await client?.close();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
