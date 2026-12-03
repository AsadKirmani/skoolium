import bcrypt from "bcryptjs";
import { db } from "./index";
import { schools, users, crmStages, notices } from "./schema";

const DEFAULT_STAGES = [
  { name: "New Enquiry", position: 1, isFinal: false },
  { name: "Contacted", position: 2, isFinal: false },
  { name: "Campus Visit", position: 3, isFinal: false },
  { name: "Interaction / Test", position: 4, isFinal: false },
  { name: "Admitted", position: 5, isFinal: true },
  { name: "Lost", position: 6, isFinal: true },
];

async function seed() {
  console.log("Seeding School CMS + CRM database...");

  const passwordHash = await bcrypt.hash("admin123", 10);

  // 1. Super Admin (Aapka account)
  await db
    .insert(users)
    .values({
      schoolId: null,
      name: "Platform Super Admin",
      email: "superadmin@schoolcms.in",
      passwordHash,
      role: "super_admin",
    })
    .onConflictDoNothing();

  // 2. School A: K-12 Heritage School (All modules enabled)
  const [schoolA] = await db
    .insert(schools)
    .values({
      name: "Green Valley Convent School",
      slug: "greenvalley",
      customDomain: null,
      phone: "+91 9876543210",
      email: "office@greenvalley.edu.in",
      whatsapp: "919876543210",
      address: "Civil Lines, Lucknow, U.P. – 226001",
      marqueeText: "Admissions Open for Session 2026–27 (Nursery to Class XI)",
      timings: {
        summer: "7:20 AM – 1:30 PM",
        winter: "8:20 AM – 2:30 PM",
      },
      themeConfig: {
        primary: "#112b4f",
        accent: "#8a5300",
        surface: "#f2efe9",
        fontHeading: "Merriweather",
        fontBody: "Inter",
      },
      enabledModules: {
        marquee: true,
        achievements: true,
        mandatoryDisclosure: true,
        tcVerification: true,
        videoGallery: true,
        admissionCrm: true,
      },
    })
    .onConflictDoNothing()
    .returning();

  // 3. School B: Playschool (Only relevant modules enabled)
  const [schoolB] = await db
    .insert(schools)
    .values({
      name: "Little Buds Preschool",
      slug: "littlebuds",
      customDomain: null,
      phone: "+91 9123456780",
      email: "hello@littlebuds.in",
      whatsapp: "919123456780",
      address: "Gomti Nagar, Lucknow, U.P. – 226010",
      marqueeText: "Playgroup, Nursery & KG Registrations Open!",
      timings: {
        summer: "8:30 AM – 12:30 PM",
        winter: "9:00 AM – 1:00 PM",
      },
      themeConfig: {
        primary: "#0f3d2e",
        accent: "#b45309",
        surface: "#f4f7f5",
        fontHeading: "Merriweather",
        fontBody: "Inter",
      },
      enabledModules: {
        marquee: true,
        achievements: false,
        mandatoryDisclosure: false,
        tcVerification: false,
        videoGallery: false,
        admissionCrm: true,
      },
    })
    .onConflictDoNothing()
    .returning();

  // Seed default stages, admin user, and sample notice for each created school
  for (const school of [schoolA, schoolB].filter(Boolean)) {
    await db
      .insert(users)
      .values({
        schoolId: school.id,
        name: `${school.name} Admin`,
        email: `admin@${school.slug}.in`,
        passwordHash,
        role: "school_admin",
      })
      .onConflictDoNothing();

    await db.insert(crmStages).values(
      DEFAULT_STAGES.map((stage) => ({
        ...stage,
        schoolId: school.id,
      }))
    );

    await db.insert(notices).values({
      schoolId: school.id,
      title: `Admissions open for 2026–27 at ${school.name}`,
      category: "Admissions",
      noticeDate: "15 Dec 2026",
      isPublished: true,
    });
  }

  console.log("Seed complete!");
  console.log("Test URLs:");
  console.log("  http://greenvalley.localhost:3000");
  console.log("  http://littlebuds.localhost:3000");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});