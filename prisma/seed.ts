import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "@/prisma/db";

if (process.env.NODE_ENV === "production") {
  throw new Error("Refusing to seed demo data in production.");
}

const DEFAULT_STAGES = [
  { name: "New Enquiry", position: 1, isFinal: false },
  { name: "Contacted", position: 2, isFinal: false },
  { name: "Campus Visit", position: 3, isFinal: false },
  { name: "Interaction / Test", position: 4, isFinal: false },
  { name: "Admitted", position: 5, isFinal: true },
  { name: "Lost", position: 6, isFinal: true },
];

async function seed() {
  const bootstrapPassword = process.env.SEED_ADMIN_PASSWORD || "DevBootstrap#2026";
  const passwordHash = await bcrypt.hash(bootstrapPassword, 12);

  // 1. Platform Super Admin
  const existingSuperAdmin = await db.orm.public.Users
    .select("id")
    .where({ email: "superadmin@schoolcms.in" })
    .first();

  if (!existingSuperAdmin) {
    await db.orm.public.Users.create({
      schoolId: null,
      name: "Platform Super Admin",
      email: "superadmin@schoolcms.in",
      passwordHash,
      role: "super_admin",
    });
  }

  // 2. K-12 School Tenant
  let k12School = await db.orm.public.Schools
    .where({ slug: "greenvalley" })
    .first();

  if (!k12School) {
    k12School = await db.orm.public.Schools.create({
      name: "Green Valley Public School",
      slug: "greenvalley",
      schoolType: "k12",
      phone: "+91 98765 43210",
      email: "info@greenvalley.in",
      whatsapp: "919876543210",
      address: "Civil Lines, Lucknow, UP",
      marqueeText: "Admissions Open for Session 2026–27 — Nursery to Class IX",
      timings: {
        summer: "7:20 AM – 1:30 PM",
        winter: "8:20 AM – 2:30 PM",
      },
      themeConfig: {
        school_type: "k12",
        preset_id: "classic_crest",
        tokens: {
          primary: "#112b4f",
          primary_foreground: "#FFFFFF",
          accent: "#8a5300",
          accent_foreground: "#FFFFFF",
          radius: "0.375rem",
          font_heading: "Merriweather",
        },
      },
      enabledModules: {
        marquee: true,
        achievements: true,
        mandatoryDisclosure: true,
        tcVerification: true,
        videoGallery: true,
        admissionCrm: true,
      },
    });

    await db.orm.public.Users.create({
      schoolId: k12School.id,
      name: "Green Valley Admin",
      email: "admin@greenvalley.in",
      passwordHash,
      role: "school_admin",
    });

    await db.orm.public.CrmStages.createAll(
      DEFAULT_STAGES.map((s) => ({ ...s, schoolId: k12School!.id }))
    );

    await db.orm.public.Notices.create({
      schoolId: k12School.id,
      title: "Admission Enquiry Desk Open for 2026–27 Session",
      category: "Admissions",
      noticeDate: "03 Dec 2026",
      isPublished: true,
    });
  }

  // 3. Preschool Tenant
  let preSchool = await db.orm.public.Schools
    .where({ slug: "littlebuds" })
    .first();

  if (!preSchool) {
    preSchool = await db.orm.public.Schools.create({
      name: "Little Buds Preschool",
      slug: "littlebuds",
      schoolType: "preschool",
      phone: "+91 98111 22233",
      email: "hello@littlebuds.in",
      whatsapp: "919811122233",
      address: "Gomti Nagar, Lucknow, UP",
      marqueeText: "Playgroup & Nursery Admissions Open",
      timings: {
        summer: "8:30 AM – 12:00 PM",
        winter: "9:00 AM – 12:30 PM",
      },
      themeConfig: {
        school_type: "preschool",
        preset_id: "sunny_play",
        tokens: {
          primary: "#b45309",
          primary_foreground: "#FFFFFF",
          accent: "#0284c7",
          accent_foreground: "#FFFFFF",
          radius: "1rem",
          font_heading: "Fredoka",
        },
      },
      enabledModules: {
        marquee: true,
        achievements: false,
        mandatoryDisclosure: false,
        tcVerification: false,
        videoGallery: false,
        admissionCrm: true,
      },
    });

    await db.orm.public.Users.create({
      schoolId: preSchool.id,
      name: "Little Buds Admin",
      email: "admin@littlebuds.in",
      passwordHash,
      role: "school_admin",
    });

    await db.orm.public.CrmStages.createAll(
      DEFAULT_STAGES.map((s) => ({ ...s, schoolId: preSchool!.id }))
    );
  }

  console.log("Seed completed.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
