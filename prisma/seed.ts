import "dotenv/config";
import bcrypt from "bcryptjs";
import {
  controlDb,
  evictTenantDb,
  getTenantDb,
  type TenantDb,
} from "@/lib/prisma/resolver";
import { encryptDbUrl } from "@/lib/prisma/crypto";

const DEFAULT_STAGES = [
  { name: "New Enquiry", position: 1, isFinal: false },
  { name: "Contacted", position: 2, isFinal: false },
  { name: "Campus Visit", position: 3, isFinal: false },
  { name: "Interaction / Test", position: 4, isFinal: false },
  { name: "Admitted", position: 5, isFinal: true },
  { name: "Lost", position: 6, isFinal: true },
] as const;

function assertSafeDbUrl(label: string, rawUrl: string | undefined): string {
  const url = rawUrl?.trim();
  if (!url) {
    throw new Error(`${label} is required.`);
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`${label} is not a valid URL.`);
  }

  const host = parsed.hostname.toLowerCase();
  const allowedExtraHost =
    process.env.SEED_ALLOWED_DB_HOST?.trim().toLowerCase();
  const isLocal =
    host === "localhost" || host === "127.0.0.1" || host === "::1";

  if (!isLocal && (!allowedExtraHost || host !== allowedExtraHost)) {
    throw new Error(
      `Refusing destructive seed on non-local host "${host}" (${label}). Set SEED_ALLOWED_DB_HOST="${host}" to explicitly allow a dev/staging remote DB.`,
    );
  }

  return url;
}

function assertSeedGuards() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed demo data in production.");
  }
  if (process.env.ALLOW_DESTRUCTIVE_SEED !== "true") {
    throw new Error(
      'Refusing destructive seed. Re-run with ALLOW_DESTRUCTIVE_SEED="true".',
    );
  }
  assertSafeDbUrl("CONTROL_DATABASE_URL", process.env.CONTROL_DATABASE_URL);
}

async function cleanTenantDb(tenantDb: TenantDb) {
  // Delete in FK-safe order
  for (const row of await tenantDb.orm.public.EnquiryLogs.select("id").all()) {
    await tenantDb.orm.public.EnquiryLogs.where({ id: row.id }).delete();
  }
  for (const row of await tenantDb.orm.public.AdmissionEnquiries.select(
    "id",
  ).all()) {
    await tenantDb.orm.public.AdmissionEnquiries.where({ id: row.id }).delete();
  }
  for (const row of await tenantDb.orm.public.CrmStages.select("id").all()) {
    await tenantDb.orm.public.CrmStages.where({ id: row.id }).delete();
  }
  for (const row of await tenantDb.orm.public.TcRecords.select("id").all()) {
    await tenantDb.orm.public.TcRecords.where({ id: row.id }).delete();
  }
  for (const row of await tenantDb.orm.public.DisclosureDocs.select(
    "id",
  ).all()) {
    await tenantDb.orm.public.DisclosureDocs.where({ id: row.id }).delete();
  }
  for (const row of await tenantDb.orm.public.Achievements.select("id").all()) {
    await tenantDb.orm.public.Achievements.where({ id: row.id }).delete();
  }
  for (const row of await tenantDb.orm.public.GalleryItems.select("id").all()) {
    await tenantDb.orm.public.GalleryItems.where({ id: row.id }).delete();
  }
  for (const row of await tenantDb.orm.public.Notices.select("id").all()) {
    await tenantDb.orm.public.Notices.where({ id: row.id }).delete();
  }
  for (const row of await tenantDb.orm.public.Programs.select("id").all()) {
    await tenantDb.orm.public.Programs.where({ id: row.id }).delete();
  }
  for (const row of await tenantDb.orm.public.Faculty.select("id").all()) {
    await tenantDb.orm.public.Faculty.where({ id: row.id }).delete();
  }
}

async function seed() {
  assertSeedGuards();

  const bootstrapPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (!bootstrapPassword || bootstrapPassword.length < 10) {
    throw new Error(
      "SEED_ADMIN_PASSWORD must be set and at least 10 characters long.",
    );
  }

  // Validate tenant DB URLs and ensure no two tenants share the same DB
  const k12DbUrl = assertSafeDbUrl(
    "SEED_K12_DATABASE_URL (or TENANT_SANDBOX_DATABASE_URL)",
    process.env.SEED_K12_DATABASE_URL ||
      process.env.TENANT_SANDBOX_DATABASE_URL,
  );
  const preschoolDbUrl = process.env.SEED_PRESCHOOL_DATABASE_URL?.trim()
    ? assertSafeDbUrl(
        "SEED_PRESCHOOL_DATABASE_URL",
        process.env.SEED_PRESCHOOL_DATABASE_URL,
      )
    : null;
  const collegeDbUrl = process.env.SEED_COLLEGE_DATABASE_URL?.trim()
    ? assertSafeDbUrl(
        "SEED_COLLEGE_DATABASE_URL",
        process.env.SEED_COLLEGE_DATABASE_URL,
      )
    : null;

  const configuredUrls = [k12DbUrl, preschoolDbUrl, collegeDbUrl].filter(
    (u): u is string => Boolean(u),
  );
  if (new Set(configuredUrls).size !== configuredUrls.length) {
    throw new Error(
      "Each seeded tenant must have a distinct PostgreSQL database URL.",
    );
  }

  const passwordHash = await bcrypt.hash(bootstrapPassword, 12);
  const seededTenantKeys: string[] = [];

  // 0. Clean Control Plane (Users first, then Schools)
  console.log("Cleaning Control Plane records...");
  const existingUsers = await controlDb.orm.public.Users.select("id").all();
  for (const u of existingUsers) {
    await controlDb.orm.public.Users.where({ id: u.id }).delete();
  }

  const existingSchools = await controlDb.orm.public.Schools.select("id").all();
  for (const s of existingSchools) {
    await controlDb.orm.public.Schools.where({ id: s.id }).delete();
  }

  // 1. Platform Super Admin
  await controlDb.orm.public.Users.create({
    schoolId: null,
    name: "Platform Super Admin",
    email: "superadmin@schoolcms.in",
    passwordHash,
    role: "super_admin",
  });

  // ==========================================
  // 2. K-12 SCHOOL TENANT (greenvalley)
  // ==========================================
  const k12TenantKey = "school_greenvalley";
  const k12EncryptedRef = encryptDbUrl(k12DbUrl);
  const k12TenantDb = getTenantDb(k12TenantKey, k12EncryptedRef);
  seededTenantKeys.push(k12TenantKey);

  console.log("Cleaning & seeding K-12 tenant DB (greenvalley)...");
  await cleanTenantDb(k12TenantDb);

  const k12School = await controlDb.orm.public.Schools.create({
    name: "Green Valley Public School",
    slug: "greenvalley",
    tenantKey: k12TenantKey,
    dbConnectionRef: k12EncryptedRef,
    provisioningStatus: "active",
    schoolType: "k12",
    phone: "+91 98765 43210",
    email: "info@greenvalley.in",
    whatsapp: "919876543210",
    address: "Civil Lines, Lucknow, UP",
    announcementText:
      "Admissions Open for Session 2026–27 — Nursery to Class XI",
    timings: {
      summer: "7:20 AM – 1:30 PM",
      winter: "8:20 AM – 2:30 PM",
      office: "8:00 AM – 3:00 PM",
    },
    themeConfig: {
      school_type: "k12",
      preset_id: "classic_navy",
      tokens: {
        primary: "#112B4F",
        primary_foreground: "#FFFFFF",
        accent: "#92400E",
        accent_foreground: "#FFFFFF",
        radius: "0.375rem",
        font_heading: "Merriweather",
      },
    },
    enabledModules: {
      achievements: true,
      mandatoryDisclosure: true,
      tcVerification: true,
      videoGallery: false,
      admissionCrm: true,
      programs: true,
      faculty: true,
      campusLife: true,
    },
    disclosureInfo: {
      general: {
        affiliationNo: "2130456",
        schoolCode: "70214",
        principalName: "Dr. Arvind Kumar Sharma",
        principalQualification: "Ph.D. (Education), M.Sc., B.Ed.",
      },
      staff: {
        principalCount: 1,
        totalTeachers: 64,
        pgt: 18,
        tgt: 24,
        prt: 22,
        teacherSectionRatio: "1:1.5",
        specialEducator: "Ms. Neha Verma",
        counsellor: "Mr. Rohan Saxena",
      },
      infrastructure: {
        campusAreaSqMtr: "12000",
        classroomsCount: "48",
        labsCount: "6",
        internetFacility: true,
        girlsToilets: 24,
        boysToilets: 24,
      },
      academics: {
        classXResults: [
          {
            year: "2025",
            registered: 140,
            passed: 140,
            passPercentage: "100%",
          },
          {
            year: "2026",
            registered: 152,
            passed: 152,
            passPercentage: "100%",
          },
        ],
        classXIIResults: [
          {
            year: "2025",
            registered: 120,
            passed: 119,
            passPercentage: "99.1%",
          },
          {
            year: "2026",
            registered: 130,
            passed: 130,
            passPercentage: "100%",
          },
        ],
      },
    },
    institutionContent: {
      about: {
        history:
          "Founded in 1998, Green Valley Public School has nurtured over 4,500 CBSE scholars with strong academic discipline, values, and leadership.",
        vision:
          "To empower every learner with curiosity, integrity, and future-ready skills.",
        mission:
          "Deliver joyful, competency-based education in a safe and inclusive campus environment.",
        principalName: "Dr. Arvind Kumar Sharma",
        principalMessage:
          "At Green Valley, we partner closely with parents to help every child discover their academic and creative strengths.",
      },
      k12: {
        boardName: "CBSE, New Delhi",
        affiliationNumber: "2130456",
        curriculumOverview:
          "NEP 2020 aligned competency-based curriculum from Foundation Stage to Senior Secondary (Science, Commerce & Humanities).",
        academicCalendarUrl:
          "https://example.com/greenvalley-calendar-2026.pdf",
        examScheduleUrl: "https://example.com/greenvalley-exams-2026.pdf",
        handbookUrl: "https://example.com/greenvalley-handbook.pdf",
        reportCardNote:
          "Holistic Progress Cards are shared after each term assessment with parent-teacher review sessions.",
        transportRoutes: [
          {
            routeName: "Route 1 — Hazratganj",
            stops: "Hazratganj, Sikandarbagh, Nishatganj, Campus",
            timing: "6:45 AM – 7:15 AM",
          },
          {
            routeName: "Route 2 — Aliganj",
            stops: "Kapoorthala, Purania, Engineering College, Campus",
            timing: "6:40 AM – 7:15 AM",
          },
        ],
        facilities: [
          {
            name: "Atal Tinkering & Robotics Lab",
            description:
              "3D printers, Arduino kits, and mentored STEM innovation projects.",
          },
          {
            name: "Central Library & Reading Hall",
            description:
              "18,000+ books, digital journals, and quiet study zones.",
          },
        ],
        clubsAndHouses: [
          {
            name: "Tagore House",
            type: "house",
            description:
              "Inter-house sports, debate, and cultural championship house.",
          },
          {
            name: "Eco & Sustainability Club",
            type: "club",
            description:
              "Student-led plantation drives and zero-waste campus initiatives.",
          },
        ],
      },
    },
  });

  const k12Admin = await controlDb.orm.public.Users.create({
    schoolId: k12School.id,
    name: "Green Valley Admin",
    email: "admin@greenvalley.in",
    passwordHash,
    role: "school_admin",
  });

  await controlDb.orm.public.Users.createAll([
    {
      schoolId: k12School.id,
      name: "Green Valley CMS Manager",
      email: "cms@greenvalley.in",
      passwordHash,
      role: "cms_manager",
    },
    {
      schoolId: k12School.id,
      name: "Green Valley CRM Counsellor",
      email: "crm@greenvalley.in",
      passwordHash,
      role: "crm_manager",
    },
  ]);

  const k12Stages = await k12TenantDb.orm.public.CrmStages.createAll([
    ...DEFAULT_STAGES,
  ]);

  const k12Leads = await k12TenantDb.orm.public.AdmissionEnquiries.createAll([
    {
      stageId: k12Stages[0]?.id ?? null,
      studentName: "Aarav Mishra",
      parentName: "Rajesh Mishra",
      phone: "9876500011",
      classApplyingFor: "Class VI",
      source: "website",
      notes: "Requested bus route details for Aliganj.",
      metadata: { previousSchool: "City Montessori School" },
    },
    {
      stageId: k12Stages[1]?.id ?? null,
      assignedToUserId: k12Admin.id,
      studentName: "Ananya Singh",
      parentName: "Sunita Singh",
      phone: "9876500022",
      classApplyingFor: "Class XI — Science",
      source: "walk_in",
      notes: "Scored 94% in Class X pre-boards.",
      metadata: { previousSchool: "Loreto Convent" },
    },
  ]);

  await k12TenantDb.orm.public.EnquiryLogs.createAll(
    k12Leads.map((lead) => ({
      enquiryId: lead.id,
      userId: k12Admin.id,
      action: "created" as const,
      remark: `Enquiry created via ${lead.source}`,
    })),
  );

  await k12TenantDb.orm.public.Notices.createAll([
    {
      title: "Admission Enquiry Desk Open for 2026–27 Session",
      category: "Admissions",
      noticeDate: "03 Dec 2026",
      isPublished: true,
    },
    {
      title: "Winter Timing Schedule Effective from 15 Dec 2026",
      category: "General",
      noticeDate: "05 Dec 2026",
      isPublished: true,
    },
  ]);

  await k12TenantDb.orm.public.GalleryItems.createAll([
    {
      title: "Annual Science & Robotics Exhibition 2026",
      category: "Academics",
      eventDate: "18 Nov 2026",
      imageUrl:
        "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=900",
      isPublished: true,
    },
    {
      title: "Inter-House Annual Sports Meet",
      category: "Sports",
      eventDate: "25 Nov 2026",
      imageUrl:
        "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900",
      isPublished: true,
    },
  ]);

  await k12TenantDb.orm.public.Achievements.createAll([
    {
      groupLabel: "Class XII Board Toppers",
      session: "2025–26",
      studentName: "Riya Srivastava",
      scoreOrTitle: "98.6% (Science)",
      rankBadge: "1st in District",
      imageUrl:
        "https://images.unsplash.com/photo-1544717305-2782549b5136?w=600",
      displayOrder: 1,
      isPublished: true,
    },
    {
      groupLabel: "Class X Board Toppers",
      session: "2025–26",
      studentName: "Kabir Tiwari",
      scoreOrTitle: "99.0% Aggregate",
      rankBadge: "School Topper",
      imageUrl:
        "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600",
      displayOrder: 2,
      isPublished: true,
    },
  ]);

  await k12TenantDb.orm.public.DisclosureDocs.createAll([
    {
      code: "B1",
      title: "CBSE Affiliation Extension Certificate",
      fileUrl: "https://example.com/cbse-affiliation.pdf",
      fileSizeLabel: "420 KB",
      displayOrder: 1,
    },
    {
      code: "B4",
      title: "Building Safety & Fire NOC Certificate",
      fileUrl: "https://example.com/fire-safety-noc.pdf",
      fileSizeLabel: "310 KB",
      displayOrder: 2,
    },
  ]);

  await k12TenantDb.orm.public.TcRecords.createAll([
    {
      tcNumber: "GVPS/2026/001",
      admissionNo: "ADM-2019-104",
      studentName: "Devansh Gupta",
      fatherName: "Manoj Gupta",
      classLastStudied: "Class X",
      issueDate: "15 May 2026",
      fileUrl: "https://example.com/tc-001.pdf",
      isVerified: true,
    },
    {
      tcNumber: "GVPS/2026/002",
      admissionNo: "ADM-2018-087",
      studentName: "Meera Nair",
      fatherName: "Suresh Nair",
      classLastStudied: "Class XII",
      issueDate: "20 May 2026",
      fileUrl: "https://example.com/tc-002.pdf",
      isVerified: true,
    },
  ]);

  await k12TenantDb.orm.public.Programs.createAll([
    {
      category: "Primary Wing",
      title: "Classes I to V",
      eligibility: "Age 6+ years for Class I as on 31 March",
      durationOrAge: "5 Years",
      feeSummary: "₹3,800 / month",
      intake: "35 per section",
      description:
        "Foundational literacy, numeracy, environmental studies, and activity labs.",
      displayOrder: 1,
      isPublished: true,
    },
    {
      category: "Senior Secondary",
      title: "Class XI & XII — Science (PCM / PCB)",
      eligibility: "Minimum 75% in Class X Board Exams",
      durationOrAge: "2 Years",
      feeSummary: "₹5,400 / month",
      intake: "40 per stream",
      description:
        "Physics, Chemistry, Mathematics/Biology with integrated lab practicals.",
      syllabusUrl: "https://example.com/xi-science-syllabus.pdf",
      displayOrder: 2,
      isPublished: true,
    },
  ]);

  await k12TenantDb.orm.public.Faculty.createAll([
    {
      name: "Dr. Arvind Kumar Sharma",
      designation: "Principal",
      department: "Administration",
      qualification: "Ph.D., M.Sc., B.Ed.",
      experience: "22 Years",
      bio: "Leading academic innovation and holistic student development.",
      displayOrder: 1,
      isPublished: true,
    },
    {
      name: "Mrs. Shalini Kapoor",
      designation: "PGT Physics",
      department: "Science",
      qualification: "M.Sc. Physics, B.Ed.",
      experience: "14 Years",
      bio: "Mentors senior secondary board students and science olympiad teams.",
      displayOrder: 2,
      isPublished: true,
    },
  ]);

  // ==========================================
  // 3. PRESCHOOL TENANT (littlebuds) — Optional
  // ==========================================
  if (preschoolDbUrl) {
    const preTenantKey = "school_littlebuds";
    const preEncryptedRef = encryptDbUrl(preschoolDbUrl);
    const preTenantDb = getTenantDb(preTenantKey, preEncryptedRef);
    seededTenantKeys.push(preTenantKey);

    console.log("Cleaning & seeding Preschool tenant DB (littlebuds)...");
    await cleanTenantDb(preTenantDb);

    const preSchool = await controlDb.orm.public.Schools.create({
      name: "Little Buds Preschool",
      slug: "littlebuds",
      tenantKey: preTenantKey,
      dbConnectionRef: preEncryptedRef,
      provisioningStatus: "active",
      schoolType: "preschool",
      phone: "+91 98111 22233",
      email: "hello@littlebuds.in",
      whatsapp: "919811122233",
      address: "Gomti Nagar, Lucknow, UP",
      announcementText:
        "Playgroup, Nursery & Daycare Admissions Open for 2026–27",
      timings: {
        summer: "8:30 AM – 12:00 PM",
        winter: "9:00 AM – 12:30 PM",
        office: "8:30 AM – 5:30 PM",
      },
      themeConfig: {
        school_type: "preschool",
        preset_id: "warm_sunshine",
        tokens: {
          primary: "#9A3412",
          primary_foreground: "#FFFFFF",
          accent: "#0369A1",
          accent_foreground: "#FFFFFF",
          radius: "1rem",
          font_heading: "Fredoka",
        },
      },
      enabledModules: {
        achievements: false,
        mandatoryDisclosure: false,
        tcVerification: false,
        videoGallery: false,
        admissionCrm: true,
        programs: true,
        faculty: true,
        campusLife: true,
      },
      institutionContent: {
        about: {
          history:
            "Established in 2016 in Gomti Nagar, Little Buds Preschool gives toddlers a warm, playful first step outside home.",
          vision:
            "To make early childhood joyful, safe, and filled with hands-on discovery.",
          mission:
            "Nurture social confidence, language readiness, and curiosity through Montessori-inspired play.",
          principalName: "Ms. Ritu Mehra",
          principalMessage:
            "Every child learns best when they feel loved, heard, and free to explore at their own pace.",
        },
        preschool: {
          curriculumApproach:
            "Montessori-inspired play-based learning focused on sensory play, storytelling, motor skills, and joyful curiosity.",
          teacherChildRatio: "1:8",
          daycareTimings: "8:30 AM – 6:30 PM (Mon–Sat)",
          daycareDetails:
            "Safe nap rooms, freshly prepared nutritious meals, supervised outdoor play, and daily parent app updates.",
          safetyAndCctvPolicy:
            "100% CCTV-monitored classrooms, child-safe rounded furniture, daily sanitization, and police-verified female support staff.",
          transportInfo:
            "GPS-enabled AC vans with female attendant and OTP-verified pickup-drop handover.",
          holidayCalendarUrl:
            "https://example.com/littlebuds-holidays-2026.pdf",
          ageCriteria: [
            { programName: "Playgroup", minMonths: 18, maxMonths: 30 },
            { programName: "Nursery", minMonths: 30, maxMonths: 42 },
            { programName: "LKG", minMonths: 42, maxMonths: 54 },
            { programName: "UKG", minMonths: 54, maxMonths: 66 },
          ],
          parentTestimonials: [
            {
              parentName: "Pooja Malhotra",
              childProgram: "Nursery",
              quote:
                "My daughter wakes up excited for school every morning. The teachers are so warm and patient.",
            },
            {
              parentName: "Vikram Joshi",
              childProgram: "Daycare",
              quote:
                "Clean campus, transparent CCTV safety, and genuinely caring staff—huge peace of mind for working parents.",
            },
          ],
        },
      },
    });

    const preAdmin = await controlDb.orm.public.Users.create({
      schoolId: preSchool.id,
      name: "Little Buds Admin",
      email: "admin@littlebuds.in",
      passwordHash,
      role: "school_admin",
    });

    const preStages = await preTenantDb.orm.public.CrmStages.createAll([
      ...DEFAULT_STAGES,
    ]);

    const preLeads = await preTenantDb.orm.public.AdmissionEnquiries.createAll([
      {
        stageId: preStages[0]?.id ?? null,
        studentName: "Vihaan Agarwal",
        parentName: "Neha Agarwal",
        phone: "9811100044",
        classApplyingFor: "Playgroup",
        source: "website",
        notes: "Interested in half-day daycare as well.",
        metadata: { childDob: "2024-06-15", trialClassRequested: true },
      },
      {
        stageId: preStages[2]?.id ?? null,
        assignedToUserId: preAdmin.id,
        studentName: "Myra Khan",
        parentName: "Imran Khan",
        phone: "9811100055",
        classApplyingFor: "Nursery",
        source: "referral",
        notes: "Campus visit scheduled for Saturday 11 AM.",
        metadata: { childDob: "2023-09-10", trialClassRequested: false },
      },
    ]);

    await preTenantDb.orm.public.EnquiryLogs.createAll(
      preLeads.map((lead) => ({
        enquiryId: lead.id,
        userId: preAdmin.id,
        action: "created" as const,
        remark: `Enquiry created via ${lead.source}`,
      })),
    );

    await preTenantDb.orm.public.Notices.createAll([
      {
        title: "Grandparents' Day Celebration on 14 Dec 2026",
        category: "Events",
        noticeDate: "04 Dec 2026",
        isPublished: true,
      },
      {
        title: "Winter Care & Uniform Advisory for Playgroup & Nursery",
        category: "General",
        noticeDate: "05 Dec 2026",
        isPublished: true,
      },
    ]);

    await preTenantDb.orm.public.GalleryItems.createAll([
      {
        title: "Sensory Art & Clay Modelling Morning",
        category: "Activities",
        eventDate: "20 Nov 2026",
        imageUrl:
          "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=900",
        isPublished: true,
      },
      {
        title: "Outdoor Garden Playtime",
        category: "Campus",
        eventDate: "28 Nov 2026",
        imageUrl:
          "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=900",
        isPublished: true,
      },
    ]);

    await preTenantDb.orm.public.Programs.createAll([
      {
        category: "Early Years",
        title: "Playgroup",
        eligibility: "1.5 to 2.5 Years",
        durationOrAge: "9:00 AM – 11:30 AM",
        feeSummary: "₹3,200 / month",
        intake: "16 children per batch",
        description:
          "Gentle transition from home with music, rhythm, and sensory discovery.",
        displayOrder: 1,
        isPublished: true,
      },
      {
        category: "Foundation",
        title: "Nursery",
        eligibility: "2.5 to 3.5 Years",
        durationOrAge: "9:00 AM – 12:00 PM",
        feeSummary: "₹3,600 / month",
        intake: "18 children per batch",
        description:
          "Phonics readiness, storytelling, number play, and social confidence.",
        displayOrder: 2,
        isPublished: true,
      },
    ]);

    await preTenantDb.orm.public.Faculty.createAll([
      {
        name: "Ms. Ritu Mehra",
        designation: "Centre Head & Montessori Lead",
        department: "Early Childhood",
        qualification: "M.A. Child Development, Montessori Diploma",
        experience: "11 Years",
        bio: "Specializes in joyful early-years pedagogy and parent counseling.",
        displayOrder: 1,
        isPublished: true,
      },
      {
        name: "Ms. Ankita Dubey",
        designation: "Senior Nursery Educator",
        department: "Foundation",
        qualification: "B.A., NTT",
        experience: "7 Years",
        bio: "Creates engaging storytelling and phonics-based classroom sessions.",
        displayOrder: 2,
        isPublished: true,
      },
    ]);
  } else {
    console.log(
      "Skipping Preschool tenant (SEED_PRESCHOOL_DATABASE_URL not set).",
    );
  }

  // ==========================================
  // 4. COLLEGE TENANT (apexcollege) — Optional
  // ==========================================
  if (collegeDbUrl) {
    const colTenantKey = "school_apexcollege";
    const colEncryptedRef = encryptDbUrl(collegeDbUrl);
    const colTenantDb = getTenantDb(colTenantKey, colEncryptedRef);
    seededTenantKeys.push(colTenantKey);

    console.log("Cleaning & seeding College tenant DB (apexcollege)...");
    await cleanTenantDb(colTenantDb);

    const college = await controlDb.orm.public.Schools.create({
      name: "Apex Institute of Technology & Management",
      slug: "apexcollege",
      tenantKey: colTenantKey,
      dbConnectionRef: colEncryptedRef,
      provisioningStatus: "active",
      schoolType: "college",
      phone: "+91 98222 33344",
      email: "admissions@apexcollege.edu.in",
      whatsapp: "919822233344",
      address: "Sitapur Road, Lucknow, UP",
      announcementText:
        "B.Tech, BCA & MBA Admissions Open for 2026–27 — Merit Scholarships Available",
      timings: {
        summer: "9:00 AM – 4:30 PM",
        winter: "9:30 AM – 5:00 PM",
        office: "9:00 AM – 5:30 PM",
      },
      themeConfig: {
        school_type: "college",
        preset_id: "academic_indigo",
        tokens: {
          primary: "#1E3A8A",
          primary_foreground: "#FFFFFF",
          accent: "#047857",
          accent_foreground: "#FFFFFF",
          radius: "0.375rem",
          font_heading: "Inter",
        },
      },
      enabledModules: {
        achievements: true,
        mandatoryDisclosure: false,
        tcVerification: false,
        videoGallery: false,
        admissionCrm: true,
        programs: true,
        faculty: true,
        campusLife: true,
      },
      institutionContent: {
        about: {
          history:
            "Founded in 2008, Apex Institute of Technology & Management is a NAAC A+ accredited institution producing industry-ready engineers and management leaders.",
          vision:
            "To be a premier hub of applied research, innovation, and industry-aligned higher education.",
          mission:
            "Bridge academia and industry through hands-on labs, live internships, and ethical leadership.",
          principalName: "Prof. (Dr.) Rajeev Rastogi",
          principalMessage:
            "We prepare graduates not just for their first campus placement, but for lifelong innovation and leadership.",
        },
        college: {
          affiliationDetails:
            "Affiliated to Dr. A.P.J. Abdul Kalam Technical University (AKTU) & Approved by AICTE",
          naacGrade: "A+",
          nirfRank: "Top 150 Band",
          prospectusUrl: "https://example.com/apex-prospectus-2026.pdf",
          academicCalendarUrl:
            "https://example.com/apex-academic-calendar-2026.pdf",
          placementOverview:
            "Dedicated Training & Placement Cell running coding bootcamps, mock interviews, and industry internships from Semester 5.",
          scholarshipInfo:
            "Up to 50% tuition fee waiver for students scoring 90%+ in 10+2 or top JEE/CUET percentiles, plus UP Govt. scholarships.",
          placementStats: [
            { label: "Highest Package", value: "18.5 LPA" },
            { label: "Average Package", value: "6.4 LPA" },
            { label: "Placement Rate", value: "93%" },
            { label: "Recruiting Partners", value: "120+" },
          ],
          topRecruiters: [
            "TCS",
            "Infosys",
            "Wipro",
            "Deloitte",
            "Capgemini",
            "HCLTech",
          ],
          facilities: [
            {
              name: "AI & Cloud Computing Lab",
              description:
                "GPU workstations and cloud sandboxes for final-year research projects.",
            },
            {
              name: "Innovation & Incubation Cell",
              description:
                "Seed mentorship and workspace for student startups.",
            },
          ],
          researchHighlights: [
            {
              title: "45+ IEEE & Scopus Indexed Publications in 2025–26",
              summary:
                "Faculty and UG/PG teams publishing in AI, IoT, and Sustainable Energy.",
            },
            {
              title: "DST Funded Smart Agriculture IoT Project",
              summary:
                "Collaborative grant of ₹28 Lakhs led by the CSE & ECE departments.",
            },
          ],
          clubsAndSocieties: [
            {
              name: "GDSC & Coding Society",
              description:
                "Weekly DSA contests, hackathons, and open-source sprints.",
            },
            {
              name: "E-Cell Apex",
              description:
                "Founder talks, pitch competitions, and entrepreneurship workshops.",
            },
          ],
          committees: [
            {
              name: "Anti-Ragging Squad & Helpline",
              contactOrUrl: "1800-180-5522 / antiragging@apexcollege.edu.in",
              description:
                "Zero-tolerance UGC compliant monitoring across campus and hostels.",
            },
            {
              name: "Internal Complaints & Grievance Cell",
              contactOrUrl: "grievance@apexcollege.edu.in",
              description:
                "Confidential online grievance redressal within 7 working days.",
            },
          ],
          accreditationDocs: [
            {
              title: "NAAC Cycle-2 Self Study Report (SSR)",
              fileUrl: "https://example.com/apex-naac-ssr.pdf",
            },
            {
              title: "NIRF 2026 Institutional Data Submission",
              fileUrl: "https://example.com/apex-nirf-2026.pdf",
            },
          ],
        },
      },
    });

    const colAdmin = await controlDb.orm.public.Users.create({
      schoolId: college.id,
      name: "Apex College Admin",
      email: "admin@apexcollege.edu.in",
      passwordHash,
      role: "school_admin",
    });

    const colStages = await colTenantDb.orm.public.CrmStages.createAll([
      ...DEFAULT_STAGES,
    ]);

    const colLeads = await colTenantDb.orm.public.AdmissionEnquiries.createAll([
      {
        stageId: colStages[0]?.id ?? null,
        studentName: "Siddharth Verma",
        parentName: "Alok Verma",
        phone: "9822200077",
        classApplyingFor: "B.Tech CSE",
        source: "website",
        notes: "Asked about JEE Main scholarship slab.",
        metadata: {
          lastQualification: "10+2 PCM (91.4%)",
          entranceScore: "JEE Main 94.8 Percentile",
        },
      },
      {
        stageId: colStages[1]?.id ?? null,
        assignedToUserId: colAdmin.id,
        studentName: "Priya Pandey",
        parentName: "Dinesh Pandey",
        phone: "9822200088",
        classApplyingFor: "MBA (Finance)",
        source: "call",
        notes: "Requested hostel fee structure.",
        metadata: {
          lastQualification: "B.Com (Hons) — 78%",
          entranceScore: "CUET PG 245",
        },
      },
    ]);

    await colTenantDb.orm.public.EnquiryLogs.createAll(
      colLeads.map((lead) => ({
        enquiryId: lead.id,
        userId: colAdmin.id,
        action: "created" as const,
        remark: `Enquiry created via ${lead.source}`,
      })),
    );

    await colTenantDb.orm.public.Notices.createAll([
      {
        title: "Odd Semester Examination Form Submission Open till 18 Dec 2026",
        category: "Exams",
        noticeDate: "04 Dec 2026",
        isPublished: true,
      },
      {
        title: "TCS & Infosys Campus Recruitment Drive — Register by 20 Dec",
        category: "Placements",
        noticeDate: "05 Dec 2026",
        isPublished: true,
      },
    ]);

    await colTenantDb.orm.public.GalleryItems.createAll([
      {
        title: "Annual Convocation Ceremony 2026",
        category: "Events",
        eventDate: "12 Nov 2026",
        imageUrl:
          "https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?w=900",
        isPublished: true,
      },
      {
        title: "Apex HackFest 24-Hour Coding Marathon",
        category: "Tech",
        eventDate: "26 Nov 2026",
        imageUrl:
          "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900",
        isPublished: true,
      },
    ]);

    await colTenantDb.orm.public.Achievements.createAll([
      {
        groupLabel: "University Rank Holders",
        session: "2025–26",
        studentName: "Harshita Rai",
        scoreOrTitle: "9.64 CGPA — B.Tech CSE",
        rankBadge: "Gold Medalist",
        imageUrl:
          "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600",
        displayOrder: 1,
        isPublished: true,
      },
      {
        groupLabel: "National Hackathon Winners",
        session: "2025–26",
        studentName: "Team ByteForge (CSE)",
        scoreOrTitle: "Smart India Hackathon Winner",
        rankBadge: "1st Prize",
        imageUrl:
          "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600",
        displayOrder: 2,
        isPublished: true,
      },
    ]);

    await colTenantDb.orm.public.Programs.createAll([
      {
        category: "UG",
        title: "B.Tech — Computer Science & Engineering",
        eligibility: "10+2 with PCM, minimum 55% aggregate",
        durationOrAge: "4 Years (8 Semesters)",
        feeSummary: "₹1,15,000 / year",
        intake: "180 Seats",
        description:
          "Specializations in AI/ML, Cloud Computing, and Full-Stack Engineering.",
        syllabusUrl: "https://example.com/btech-cse-syllabus.pdf",
        displayOrder: 1,
        isPublished: true,
      },
      {
        category: "PG",
        title: "MBA — Finance, Marketing & HR",
        eligibility: "Graduation in any discipline with minimum 50% marks",
        durationOrAge: "2 Years (4 Semesters)",
        feeSummary: "₹1,05,000 / year",
        intake: "120 Seats",
        description:
          "Case-study pedagogy, summer corporate internships, and analytics electives.",
        syllabusUrl: "https://example.com/mba-syllabus.pdf",
        displayOrder: 2,
        isPublished: true,
      },
    ]);

    await colTenantDb.orm.public.Faculty.createAll([
      {
        name: "Prof. (Dr.) Rajeev Rastogi",
        designation: "Professor & HOD",
        department: "Computer Science & Engineering",
        qualification: "Ph.D. (IIT Roorkee), M.Tech",
        experience: "19 Years",
        bio: "Researcher in Distributed Systems and Machine Learning with 30+ publications.",
        displayOrder: 1,
        isPublished: true,
      },
      {
        name: "Dr. Meenakshi Awasthi",
        designation: "Associate Professor",
        department: "Management Studies",
        qualification: "Ph.D. (Finance), MBA",
        experience: "13 Years",
        bio: "Leads corporate finance workshops and industry placement readiness.",
        displayOrder: 2,
        isPublished: true,
      },
    ]);
  } else {
    console.log("Skipping College tenant (SEED_COLLEGE_DATABASE_URL not set).");
  }

  // Close pooled connections cleanly
  for (const key of seededTenantKeys) {
    evictTenantDb(key);
  }
  await controlDb.close();

  console.log("Seed completed cleanly.");
  console.log("Demo logins (using SEED_ADMIN_PASSWORD from env):");
  console.log("  Super Admin : superadmin@schoolcms.in");
  console.log("  K-12 Admin  : admin@greenvalley.in   (/greenvalley)");
  console.log("  K-12 CMS    : cms@greenvalley.in     (/greenvalley)");
  console.log("  K-12 CRM    : crm@greenvalley.in     (/greenvalley)");
  if (preschoolDbUrl) {
    console.log("  Preschool   : admin@littlebuds.in    (/littlebuds)");
  }
  if (collegeDbUrl) {
    console.log("  College     : admin@apexcollege.edu.in (/apexcollege)");
  }
}

seed()
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error("Seed failed:", err);
    await controlDb.close().catch(() => {});
    process.exit(1);
  });
