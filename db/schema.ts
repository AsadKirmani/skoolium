import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
  unique,
  foreignKey,
} from "drizzle-orm/pg-core";

// --- ENUMS ---
export const userRoleEnum = pgEnum("user_role", [
  "super_admin",
  "school_admin",
  "clerk",
  "counselor",
]);

export const leadSourceEnum = pgEnum("lead_source", [
  "website",
  "whatsapp",
  "walk_in",
  "call",
  "referral",
]);

// --- JSONB TYPES ---
export type SchoolType = "preschool" | "k12" | "college";

export interface ThemeTokens {
  primary: string;
  primary_foreground: string;
  accent: string;
  accent_foreground: string;
  radius: string;
  font_heading: string;
}

export interface TenantThemeConfig {
  school_type: SchoolType;
  preset_id: string;
  tokens: ThemeTokens;
}

export type ThemeConfig = TenantThemeConfig;

export interface EnabledModules {
  marquee: boolean;
  achievements: boolean;
  mandatoryDisclosure: boolean;
  tcVerification: boolean;
  videoGallery: boolean;
  admissionCrm: boolean;
}

export interface SchoolTimings {
  summer?: string;
  winter?: string;
  office?: string;
}
export interface MandatoryDisclosureInfo {
  general?: {
    affiliationNo?: string;
    schoolCode?: string;
    principalName?: string;
    principalQualification?: string;
  };
  staff?: {
    principalCount?: number;
    totalTeachers?: number;
    pgt?: number;
    tgt?: number;
    prt?: number;
    teacherSectionRatio?: string;
    specialEducator?: string;
    counsellor?: string;
  };
  infrastructure?: {
    campusAreaSqMtr?: string;
    classroomsCount?: string;
    labsCount?: string;
    internetFacility?: boolean;
    girlsToilets?: number;
    boysToilets?: number;
    inspectionVideoUrl?: string;
  };
  academics?: {
    classXResults?: Array<{
      year: string;
      registered: number;
      passed: number;
      passPercentage: string;
    }>;
    classXIIResults?: Array<{
      year: string;
      registered: number;
      passed: number;
      passPercentage: string;
    }>;
  };
}

// ==========================================
// 1. CORE TENANT & AUTH
// ==========================================

export const schools = pgTable(
  "schools",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    customDomain: text("custom_domain"),
    logoUrl: text("logo_url"),
    phone: text("phone"),
    email: text("email"),
    whatsapp: text("whatsapp"),
    address: text("address"),
    marqueeText: text("marquee_text"),
    timings: jsonb("timings").$type<SchoolTimings>().default({}),
    disclosureInfo: jsonb("disclosure_info").$type<MandatoryDisclosureInfo>().default({}),
    themeConfig: jsonb("theme_config").$type<TenantThemeConfig>().notNull(),
    enabledModules: jsonb("enabled_modules").$type<EnabledModules>().notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("schools_slug_idx").on(t.slug),
    uniqueIndex("schools_domain_idx").on(t.customDomain),
  ],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id").references(() => schools.id, {
      onDelete: "cascade",
    }), // null for super_admin
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").default("clerk").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("users_email_idx").on(t.email),
    index("users_school_idx").on(t.schoolId),
    unique("users_school_id_uq").on(t.schoolId, t.id),
  ],
);

// ==========================================
// 2. GENERIC WEBSITE CMS
// ==========================================

export const notices = pgTable(
  "notices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .references(() => schools.id, { onDelete: "cascade" })
      .notNull(),
    title: text("title").notNull(),
    category: text("category").default("General").notNull(),
    noticeDate: text("notice_date").notNull(),
    attachmentUrl: text("attachment_url"),
    isPublished: boolean("is_published").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("notices_school_pub_idx").on(t.schoolId, t.isPublished)],
);

export const achievements = pgTable(
  "achievements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .references(() => schools.id, { onDelete: "cascade" })
      .notNull(),
    groupLabel: text("group_label").notNull(),
    session: text("session").notNull(),
    studentName: text("student_name").notNull(),
    scoreOrTitle: text("score_or_title").notNull(),
    rankBadge: text("rank_badge"),
    imageUrl: text("image_url"),
    displayOrder: integer("display_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("achievements_school_group_idx").on(t.schoolId, t.groupLabel)],
);

export const galleryItems = pgTable(
  "gallery_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .references(() => schools.id, { onDelete: "cascade" })
      .notNull(),
    title: text("title").notNull(),
    category: text("category").default("Events").notNull(),
    eventDate: text("event_date"),
    imageUrl: text("image_url").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("gallery_school_cat_idx").on(t.schoolId, t.category)],
);

export const disclosureDocs = pgTable(
  "disclosure_docs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .references(() => schools.id, { onDelete: "cascade" })
      .notNull(),
    code: text("code").notNull(),
    title: text("title").notNull(),
    fileUrl: text("file_url").notNull(),
    fileSizeLabel: text("file_size_label"),
    displayOrder: integer("display_order").default(0).notNull(),
  },
  (t) => [index("disclosure_school_idx").on(t.schoolId)],
);

export const tcRecords = pgTable(
  "tc_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .references(() => schools.id, { onDelete: "cascade" })
      .notNull(),
    tcNumber: text("tc_number").notNull(),
    admissionNo: text("admission_no").notNull(),
    studentName: text("student_name").notNull(),
    fatherName: text("father_name").notNull(),
    classLastStudied: text("class_last_studied").notNull(),
    issueDate: text("issue_date").notNull(),
    fileUrl: text("file_url"),
    isVerified: boolean("is_verified").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("tc_school_number_idx").on(t.schoolId, t.tcNumber)],
);

// ==========================================
// 3. GENERIC ADMISSION CRM
// ==========================================

export const crmStages = pgTable(
  "crm_stages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .references(() => schools.id, { onDelete: "cascade" })
      .notNull(),
    name: text("name").notNull(),
    position: integer("position").notNull(),
    isFinal: boolean("is_final").default(false).notNull(),
  },
  (t) => [
    uniqueIndex("crm_stage_school_position_idx").on(t.schoolId, t.position),
    unique("crm_stage_school_id_uq").on(t.schoolId, t.id),
  ],
);

export const admissionEnquiries = pgTable(
  "admission_enquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .references(() => schools.id, { onDelete: "cascade" })
      .notNull(),
    stageId: uuid("stage_id"),
    assignedTo: uuid("assigned_to"),
    studentName: text("student_name").notNull(),
    parentName: text("parent_name").notNull(),
    phone: text("phone").notNull(),
    classApplyingFor: text("class_applying_for").notNull(),
    source: leadSourceEnum("source").default("website").notNull(),
    nextFollowUpAt: timestamp("next_follow_up_at"),
    idempotencyKey: text("idempotency_key").unique(),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("enquiries_school_stage_idx").on(t.schoolId, t.stageId),
    index("enquiries_followup_idx").on(t.schoolId, t.nextFollowUpAt),
    unique("enquiries_school_id_uq").on(t.schoolId, t.id),
    foreignKey({
      name: "enquiries_school_stage_fk",
      columns: [t.schoolId, t.stageId],
      foreignColumns: [crmStages.schoolId, crmStages.id],
    }).onDelete("set null"),
    foreignKey({
      name: "enquiries_school_assignee_fk",
      columns: [t.schoolId, t.assignedTo],
      foreignColumns: [users.schoolId, users.id],
    }).onDelete("set null"),
  ],
);

export const enquiryLogs = pgTable(
  "enquiry_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    schoolId: uuid("school_id")
      .references(() => schools.id, { onDelete: "cascade" })
      .notNull(),
    enquiryId: uuid("enquiry_id").notNull(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    remark: text("remark").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("enquiry_logs_enquiry_idx").on(t.enquiryId),
    foreignKey({
      name: "enquiry_logs_school_enquiry_fk",
      columns: [t.schoolId, t.enquiryId],
      foreignColumns: [admissionEnquiries.schoolId, admissionEnquiries.id],
    }).onDelete("cascade"),
  ],
);
