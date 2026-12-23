import { z } from "zod";
import type { SchoolType } from "@/types/school";
import { isoDateTimeSchema } from "@/lib/date-utils";
import {
  dobSchema,
  indianPhoneSchema,
  optionalCalendarDateSchema,
} from "./primitives";

// ==========================================
// SHARED HELPERS
// ==========================================

const optionalDobSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    if (val === "") return;
    const parsed = dobSchema.safeParse(val);
    if (!parsed.success) {
      ctx.addIssue({
        code: "custom",
        message:
          parsed.error.issues[0]?.message ||
          "Invalid date of birth (YYYY-MM-DD)",
      });
    }
  })
  .optional()
  .transform((val) => (val ? val : undefined));

const optionalIsoDateTimeSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    if (val === "") return;
    const parsed = isoDateTimeSchema.safeParse(val);
    if (!parsed.success) {
      ctx.addIssue({
        code: "custom",
        message:
          parsed.error.issues[0]?.message ||
          "Invalid date format. Use ISO-8601 date/time.",
      });
    }
  })
  .nullable()
  .optional()
  .transform((val) => {
    if (!val) return null;
    const parsed = isoDateTimeSchema.safeParse(val);
    return parsed.success ? parsed.data : null;
  });

// ==========================================
// 1. CATEGORY-SPECIFIC ENQUIRY METADATA
// ==========================================

const invalidSchoolTypeSchema = z
  .object({})
  .strict()
  .refine(() => false, { message: "Invalid school type" });

const preschoolMetaSchema = z
  .object({
    childDob: optionalDobSchema,
    trialClassRequested: z.boolean().optional(),
  })
  .strict();

const k12MetaSchema = z
  .object({
    previousSchool: z.string().trim().max(140).optional(),
  })
  .strict();

const collegeMetaSchema = z
  .object({
    lastQualification: z.string().trim().max(160).optional(),
    entranceScore: z.string().trim().max(120).optional(),
  })
  .strict();

export function parseEnquiryMetadata(schoolType: SchoolType, raw: unknown) {
  const input = raw === undefined || raw === null ? {} : raw;
  if (
    schoolType !== "preschool" &&
    schoolType !== "k12" &&
    schoolType !== "college"
  ) {
    return invalidSchoolTypeSchema.safeParse({});
  }
  if (typeof input !== "object" || Array.isArray(input)) {
    return z.object({}).strict().safeParse(input);
  }
  if (schoolType === "preschool") return preschoolMetaSchema.safeParse(input);
  if (schoolType === "k12") return k12MetaSchema.safeParse(input);
  return collegeMetaSchema.safeParse(input);
}

export const enquiryDetailsSchema = z
  .object({
    childDob: optionalDobSchema,
    trialClassRequested: z.boolean().optional(),
    previousSchool: z.string().trim().max(140).optional(),
    lastQualification: z.string().trim().max(160).optional(),
    entranceScore: z.string().trim().max(120).optional(),
  })
  .strict();

// ==========================================
// 2. PUBLIC & ADMIN ENQUIRIES
// ==========================================

export const publicEnquirySchema = z
  .object({
    studentName: z.string().trim().min(2, "Student name is required").max(100),
    parentName: z
      .string()
      .trim()
      .min(2, "Parent/Guardian name is required")
      .max(100),
    phone: indianPhoneSchema,
    classApplyingFor: z
      .string()
      .trim()
      .min(1, "Please enter a class/course")
      .max(60),
    notes: z
      .string()
      .trim()
      .max(500, "Notes must be under 500 characters")
      .optional(),
    website: z.string().max(1000).optional(),
    details: enquiryDetailsSchema.optional(),
  })
  .strict();

export const ENQUIRY_SOURCES = [
  "walk_in",
  "call",
  "whatsapp",
  "website",
  "referral",
] as const;

export const createAdminEnquirySchema = z
  .object({
    studentName: z.string().trim().min(2, "Student name is required").max(100),
    parentName: z
      .string()
      .trim()
      .min(2, "Parent/Guardian name is required")
      .max(100),
    phone: indianPhoneSchema,
    classApplyingFor: z
      .string()
      .trim()
      .min(1, "Enter class or programme")
      .max(60),
    source: z.enum(ENQUIRY_SOURCES).default("walk_in"),
    nextFollowUpAt: optionalCalendarDateSchema,
  })
  .strict();

// ==========================================
// 3. ADMISSION STAGES & FOLLOW-UP LOGS
// ==========================================

export const admissionStageSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Stage name must be at least 2 characters")
      .max(60, "Stage name is too long"),
    isAdmitted: z.boolean().default(false),
    isTerminal: z.boolean().default(false),
  })
  .strict();

export const MANUAL_LOG_ACTIONS = [
  "note",
  "call",
  "whatsapp",
  "visit",
  "follow_up",
] as const;

export const createEnquiryLogSchema = z
  .object({
    action: z.enum(MANUAL_LOG_ACTIONS).default("note"),
    remark: z.string().trim().min(2, "Remark is too short").max(1000),
    nextFollowUpAt: optionalIsoDateTimeSchema,
  })
  .strict();

/** RHF schema for EnquiryTimeline (uses YYYY-MM-DD DatePicker before IST conversion) */
export const enquiryLogFormSchema = z
  .object({
    action: z.enum(["call", "whatsapp", "visit", "note"]).default("call"),
    remark: z
      .string()
      .trim()
      .min(2, "Enter a brief follow-up summary (at least 2 characters)")
      .max(1000, "Follow-up summary is too long"),
    nextFollowUpDate: optionalCalendarDateSchema,
  })
  .strict();
