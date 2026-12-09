import { z } from "zod";
import type { SchoolType } from "@/types/school";
import { isoDateTimeSchema } from "@/lib/date-utils";

function isValidCalendarDate(val: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1990 || year > 2100) return false;

  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

const dobSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date of birth (YYYY-MM-DD)")
  .refine(isValidCalendarDate, "Enter a valid calendar date of birth");

const preschoolMetaSchema = z
  .object({
    childDob: dobSchema.optional(),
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
  if (typeof input !== "object" || Array.isArray(input)) {
    return z.object({}).strict().safeParse(input);
  }
  if (schoolType === "preschool") return preschoolMetaSchema.safeParse(input);
  if (schoolType === "k12") return k12MetaSchema.safeParse(input);
  if (schoolType === "college") return collegeMetaSchema.safeParse(input);
  return z.object({}).strict().safeParse(input);
}

const hexColorSchema = z
  .string()
  .trim()
  .regex(
    /^#[0-9a-fA-F]{6}$/,
    "Must be a valid 6-digit hex color (e.g. #112b4f)",
  );

const cssLengthSchema = z
  .string()
  .trim()
  .regex(
    /^\d+(\.\d+)?(rem|px|em)$/,
    "Must be a valid CSS length like 1rem or 0.375rem",
  );

export const safeUrlOrPathSchema = z
  .string()
  .trim()
  .max(500, "URL is too long")
  .refine(
    (val) => {
      if (!val || /[\r\n\0]/.test(val)) return false;
      if (val.startsWith("/")) {
        return !val.startsWith("//") && !val.startsWith("/\\");
      }
      try {
        return new URL(val).protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid https:// URL or relative /path" },
  );

const optionalUrlSchema = safeUrlOrPathSchema
  .optional()
  .or(z.literal(""))
  .nullable()
  .transform((v) => (v ? v : null));

const ALLOWED_MAP_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "google.com",
  "www.google.com",
  "maps.google.com",
]);

const googleMapsEmbedSchema = z
  .string()
  .trim()
  .max(1500, "Location or map link is too long")
  .refine(
    (val) => {
      if (val === "") return true;
      const iframeMatch = val.match(/src=["']([^"']+)["']/i);
      const target = (iframeMatch ? iframeMatch[1] : val).trim();
      if (val.includes("<iframe") && !iframeMatch) return false;

      try {
        const parsed = new URL(target);
        return (
          parsed.protocol === "https:" && ALLOWED_MAP_HOSTS.has(parsed.hostname)
        );
      } catch {
        return false;
      }
    },
    {
      message:
        "Paste a valid Google Maps share link (maps.app.goo.gl) or Embed code",
    },
  );

// ==========================================
// 1. SCHOOL SETTINGS, THEME & MODULES
// ==========================================

export const themeTokensSchema = z
  .object({
    primary: hexColorSchema,
    primary_foreground: hexColorSchema,
    accent: hexColorSchema,
    accent_foreground: hexColorSchema,
    radius: cssLengthSchema,
    font_heading: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .regex(/^[a-zA-Z0-9\s-]+$/, "Invalid font name"),
  })
  .strict();

export const schoolTypeSchema = z.enum(["preschool", "k12", "college"]);

export const themeConfigSchema = z
  .object({
    school_type: schoolTypeSchema.optional(),
    preset_id: z.string().trim().min(1).max(60),
    tokens: themeTokensSchema,
  })
  .strict();

export const enabledModulesSchema = z
  .object({
    achievements: z.boolean(),
    mandatoryDisclosure: z.boolean(),
    tcVerification: z.boolean(),
    videoGallery: z.boolean().default(false),
    admissionCrm: z.boolean().default(true),
    programs: z.boolean().default(true),
    faculty: z.boolean().default(true),
    campusLife: z.boolean().default(true),
  })
  .strict();

export const schoolTimingsSchema = z
  .object({
    summer: z.string().trim().max(80).optional().or(z.literal("")),
    winter: z.string().trim().max(80).optional().or(z.literal("")),
    office: z.string().trim().max(80).optional().or(z.literal("")),
  })
  .strict();

export const updateSchoolSettingsSchema = z
  .object({
    name: z.string().trim().min(2, "School name is required").max(140),
    phone: z
      .string()
      .trim()
      .max(25)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    email: z
      .string()
      .trim()
      .email("Invalid email address")
      .max(120)
      .optional()
      .or(z.literal(""))
      .nullable()
      .transform((v) => (v ? v : null)),
    whatsapp: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{8,20}$/, "Invalid WhatsApp number")
      .refine((v) => {
        const digits = v.replace(/\D/g, "").length;
        return digits >= 8 && digits <= 15;
      }, "Invalid WhatsApp number")
      .optional()
      .or(z.literal(""))
      .nullable()
      .transform((v) => (v ? v : null)),
    address: z
      .string()
      .trim()
      .max(300)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    mapEmbedUrl: googleMapsEmbedSchema.optional().or(z.literal("")),
    announcementText: z
      .string()
      .trim()
      .max(240, "Announcement bar text must be under 240 characters")
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    timings: schoolTimingsSchema.optional().default({}),
    themeConfig: themeConfigSchema,
    enabledModules: enabledModulesSchema,
  })
  .strict();

// ==========================================
// 2. NOTICES & GALLERY CMS
// ==========================================

export const createNoticeSchema = z
  .object({
    title: z.string().trim().min(3, "Notice title is required").max(220),
    category: z.string().trim().min(1).max(40).default("General"),
    noticeDate: z.string().trim().min(2, "Notice date is required").max(40),
    attachmentUrl: optionalUrlSchema,
    isPublished: z.boolean().default(false),
  })
  .strict();

export const toggleNoticePublishSchema = z
  .object({
    id: z.string().uuid("Invalid notice ID"),
    isPublished: z.boolean(),
  })
  .strict();

export const deleteByIdSchema = z
  .object({
    id: z.string().uuid("Invalid ID"),
  })
  .strict();

export const createGalleryItemSchema = z
  .object({
    title: z.string().trim().min(2, "Photo title is required").max(160),
    category: z.string().trim().min(1).max(40).default("Events"),
    eventDate: z
      .string()
      .trim()
      .max(40)
      .optional()
      .or(z.literal(""))
      .nullable()
      .transform((v) => (v ? v : null)),
    imageUrl: safeUrlOrPathSchema,
    isPublished: z.boolean().default(false),
  })
  .strict();

export const toggleGalleryPublishSchema = z
  .object({
    id: z.string().uuid("Invalid gallery item ID"),
    isPublished: z.boolean(),
  })
  .strict();

// ==========================================
// 3. PUBLIC ADMISSION ENQUIRY & DISCLOSURE
// ==========================================

export const enquiryDetailsSchema = z
  .object({
    childDob: dobSchema.optional().or(z.literal("")),
    trialClassRequested: z.boolean().optional(),
    previousSchool: z.string().trim().max(140).optional().or(z.literal("")),
    lastQualification: z.string().trim().max(160).optional().or(z.literal("")),
    entranceScore: z.string().trim().max(120).optional().or(z.literal("")),
  })
  .strict();

export const publicEnquirySchema = z
  .object({
    studentName: z.string().trim().min(2, "Student name is required").max(100),
    parentName: z
      .string()
      .trim()
      .min(2, "Parent/Guardian name is required")
      .max(100),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid 10-digit phone number")
      .refine((v) => {
        const digits = v.replace(/\D/g, "").length;
        return digits >= 10 && digits <= 15;
      }, "Enter a valid 10-digit phone number"),
    classApplyingFor: z
      .string()
      .trim()
      .min(1, "Please enter a class/course")
      .max(60),
    notes: z.string().trim().max(500).optional().or(z.literal("")),
    website: z.string().max(100).optional(),
    details: enquiryDetailsSchema.optional(),
  })
  .strict();

export const createDisclosureDocSchema = z
  .object({
    code: z.string().trim().min(1, "Code is required").max(20),
    title: z.string().trim().min(3, "Title is required").max(200),
    fileUrl: safeUrlOrPathSchema,
    fileSizeLabel: z.string().trim().max(30).optional().nullable(),
    displayOrder: z.coerce.number().int().min(0).max(999).default(0),
  })
  .strict();

export const updateDisclosureDocSchema = createDisclosureDocSchema
  .partial()
  .extend({
    id: z.string().uuid("Invalid document ID"),
  })
  .strict();

const resultRowSchema = z
  .object({
    year: z.string().trim().min(4).max(10),
    registered: z.coerce.number().int().min(0),
    passed: z.coerce.number().int().min(0),
    passPercentage: z.string().trim().max(10),
  })
  .strict()
  .refine((row) => row.passed <= row.registered, {
    message: "Passed students cannot exceed registered students",
  });

export const disclosureInfoSchema = z
  .object({
    general: z
      .object({
        affiliationNo: z.string().trim().max(50).optional(),
        schoolCode: z.string().trim().max(50).optional(),
        principalName: z.string().trim().max(100).optional(),
        principalQualification: z.string().trim().max(120).optional(),
      })
      .strict()
      .optional(),
    staff: z
      .object({
        principalCount: z.coerce.number().int().min(0).optional(),
        totalTeachers: z.coerce.number().int().min(0).optional(),
        pgt: z.coerce.number().int().min(0).optional(),
        tgt: z.coerce.number().int().min(0).optional(),
        prt: z.coerce.number().int().min(0).optional(),
        teacherSectionRatio: z.string().trim().max(20).optional(),
        specialEducator: z.string().trim().max(100).optional(),
        counsellor: z.string().trim().max(100).optional(),
      })
      .strict()
      .optional(),
    infrastructure: z
      .object({
        campusAreaSqMtr: z.string().trim().max(50).optional(),
        classroomsCount: z.string().trim().max(50).optional(),
        labsCount: z.string().trim().max(50).optional(),
        internetFacility: z.boolean().optional(),
        girlsToilets: z.coerce.number().int().min(0).optional(),
        boysToilets: z.coerce.number().int().min(0).optional(),
        inspectionVideoUrl: safeUrlOrPathSchema.optional().or(z.literal("")),
      })
      .strict()
      .optional(),
    academics: z
      .object({
        classXResults: z.array(resultRowSchema).max(10).optional(),
        classXIIResults: z.array(resultRowSchema).max(10).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

// ==========================================
// 4. PROGRAMS, FACULTY & INSTITUTION CONTENT
// ==========================================

export const createProgramSchema = z
  .object({
    category: z
      .string()
      .trim()
      .min(1, "Category is required")
      .max(60)
      .default("General"),
    title: z.string().trim().min(2, "Title is required").max(140),
    eligibility: z
      .string()
      .trim()
      .max(240)
      .optional()
      .or(z.literal(""))
      .nullable(),
    durationOrAge: z
      .string()
      .trim()
      .max(100)
      .optional()
      .or(z.literal(""))
      .nullable(),
    feeSummary: z
      .string()
      .trim()
      .max(160)
      .optional()
      .or(z.literal(""))
      .nullable(),
    intake: z.string().trim().max(60).optional().or(z.literal("")).nullable(),
    description: z
      .string()
      .trim()
      .max(800)
      .optional()
      .or(z.literal(""))
      .nullable(),
    syllabusUrl: optionalUrlSchema,
    displayOrder: z.coerce.number().int().min(0).max(999).default(0),
    isPublished: z.boolean().default(false),
  })
  .strict();

export const updateProgramSchema = createProgramSchema
  .partial()
  .extend({ id: z.string().uuid("Invalid program ID") })
  .strict();

export const createFacultySchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(120),
    designation: z.string().trim().min(2, "Designation is required").max(120),
    department: z
      .string()
      .trim()
      .max(100)
      .optional()
      .or(z.literal(""))
      .nullable(),
    qualification: z
      .string()
      .trim()
      .max(160)
      .optional()
      .or(z.literal(""))
      .nullable(),
    experience: z
      .string()
      .trim()
      .max(60)
      .optional()
      .or(z.literal(""))
      .nullable(),
    photoUrl: optionalUrlSchema,
    bio: z.string().trim().max(500).optional().or(z.literal("")).nullable(),
    displayOrder: z.coerce.number().int().min(0).max(999).default(0),
    isPublished: z.boolean().default(false),
  })
  .strict();

export const updateFacultySchema = createFacultySchema
  .partial()
  .extend({ id: z.string().uuid("Invalid faculty ID") })
  .strict();

export const aboutContentSchema = z
  .object({
    history: z.string().trim().max(2500).optional().or(z.literal("")),
    vision: z.string().trim().max(1000).optional().or(z.literal("")),
    mission: z.string().trim().max(1000).optional().or(z.literal("")),
    principalName: z.string().trim().max(120).optional().or(z.literal("")),
    principalTitle: z.string().trim().max(80).optional().or(z.literal("")),
    principalPhotoUrl: safeUrlOrPathSchema.optional().or(z.literal("")),
    principalMessage: z.string().trim().max(2500).optional().or(z.literal("")),
  })
  .strict();

export const updateAboutSchema = z
  .object({
    about: aboutContentSchema,
  })
  .strict();

export const k12InstitutionContentSchema = z
  .object({
    boardName: z.string().trim().max(100).optional(),
    affiliationNumber: z.string().trim().max(60).optional(),
    curriculumOverview: z.string().trim().max(1000).optional(),
    academicCalendarUrl: safeUrlOrPathSchema.optional().or(z.literal("")),
    examScheduleUrl: safeUrlOrPathSchema.optional().or(z.literal("")),
    handbookUrl: safeUrlOrPathSchema.optional().or(z.literal("")),
    reportCardNote: z.string().trim().max(400).optional(),
    transportRoutes: z
      .array(
        z
          .object({
            routeName: z.string().trim().min(1).max(100),
            stops: z.string().trim().max(300),
            timing: z.string().trim().max(80).optional(),
          })
          .strict(),
      )
      .max(30)
      .optional(),
    facilities: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(100),
            description: z.string().trim().max(300).optional(),
          })
          .strict(),
      )
      .max(25)
      .optional(),
    clubsAndHouses: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(100),
            type: z.enum(["club", "house", "activity"]).default("club"),
            description: z.string().trim().max(300).optional(),
          })
          .strict(),
      )
      .max(25)
      .optional(),
  })
  .strict();

export const preschoolInstitutionContentSchema = z
  .object({
    curriculumApproach: z.string().trim().max(1000).optional(),
    teacherChildRatio: z.string().trim().max(40).optional(),
    daycareTimings: z.string().trim().max(120).optional(),
    daycareDetails: z.string().trim().max(800).optional(),
    safetyAndCctvPolicy: z.string().trim().max(1000).optional(),
    transportInfo: z.string().trim().max(600).optional(),
    holidayCalendarUrl: safeUrlOrPathSchema.optional().or(z.literal("")),
    ageCriteria: z
      .array(
        z
          .object({
            programName: z.string().trim().min(1).max(80),
            minMonths: z.coerce.number().int().min(6).max(120),
            maxMonths: z.coerce.number().int().min(6).max(120),
          })
          .strict()
          .refine((v) => v.minMonths <= v.maxMonths, {
            message: "Minimum age cannot exceed maximum age",
          }),
      )
      .max(10)
      .optional(),
    parentTestimonials: z
      .array(
        z
          .object({
            parentName: z.string().trim().min(1).max(100),
            childProgram: z.string().trim().max(80).optional(),
            quote: z.string().trim().min(5).max(400),
          })
          .strict(),
      )
      .max(15)
      .optional(),
  })
  .strict();

export const collegeInstitutionContentSchema = z
  .object({
    affiliationDetails: z.string().trim().max(300).optional(),
    naacGrade: z.string().trim().max(40).optional(),
    nirfRank: z.string().trim().max(60).optional(),
    prospectusUrl: safeUrlOrPathSchema.optional().or(z.literal("")),
    academicCalendarUrl: safeUrlOrPathSchema.optional().or(z.literal("")),
    placementOverview: z.string().trim().max(800).optional(),
    scholarshipInfo: z.string().trim().max(800).optional(),
    placementStats: z
      .array(
        z
          .object({
            label: z.string().trim().min(1).max(80),
            value: z.string().trim().min(1).max(60),
          })
          .strict(),
      )
      .max(10)
      .optional(),
    topRecruiters: z
      .array(z.string().trim().min(1).max(80))
      .max(30)
      .optional(),
    facilities: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(100),
            description: z.string().trim().max(300).optional(),
          })
          .strict(),
      )
      .max(25)
      .optional(),
    departments: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(100),
            hodName: z.string().trim().max(100).optional().or(z.literal("")),
            description: z.string().trim().max(300).optional(),
          })
          .strict(),
      )
      .max(25)
      .optional(),
    researchHighlights: z
      .array(
        z
          .object({
            title: z.string().trim().min(1).max(160),
            summary: z.string().trim().max(300).optional(),
          })
          .strict(),
      )
      .max(20)
      .optional(),
    clubsAndSocieties: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(100),
            description: z.string().trim().max(300).optional(),
          })
          .strict(),
      )
      .max(25)
      .optional(),
    committees: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(120),
            contactOrUrl: z.string().trim().max(200).optional(),
            description: z.string().trim().max(300).optional(),
          })
          .strict(),
      )
      .max(15)
      .optional(),
    accreditationDocs: z
      .array(
        z
          .object({
            title: z.string().trim().min(1).max(140),
            fileUrl: safeUrlOrPathSchema,
          })
          .strict(),
      )
      .max(20)
      .optional(),
  })
  .strict();

export const institutionContentSchema = z
  .object({
    about: aboutContentSchema.optional(),
    mapEmbedUrl: googleMapsEmbedSchema.optional().or(z.literal("")),
    k12: k12InstitutionContentSchema.optional(),
    preschool: preschoolInstitutionContentSchema.optional(),
    college: collegeInstitutionContentSchema.optional(),
  })
  .strict();

export function validateInstitutionContentForType(
  schoolType: SchoolType,
  rawBody: unknown,
):
  | { success: true; categoryData: Record<string, unknown> }
  | { success: false; message: string } {
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return { success: false, message: "Invalid content payload" };
  }

  const body = rawBody as Record<string, unknown>;
  const allCategories: SchoolType[] = ["preschool", "k12", "college"];
  const unrelatedKeys = allCategories.filter(
    (cat) => cat !== schoolType && body[cat] !== undefined,
  );

  if (unrelatedKeys.length > 0) {
    return {
      success: false,
      message: `Fields for ${unrelatedKeys.join(", ")} are not allowed for a ${schoolType} institution`,
    };
  }

  const unknownTopKeys = Object.keys(body).filter((k) => k !== schoolType);
  if (unknownTopKeys.length > 0) {
    return {
      success: false,
      message: `Unexpected field(s): ${unknownTopKeys.join(", ")}`,
    };
  }

  if (body[schoolType] === undefined) {
    return {
      success: false,
      message: `Missing ${schoolType} content payload`,
    };
  }

  const schema =
    schoolType === "preschool"
      ? preschoolInstitutionContentSchema
      : schoolType === "k12"
        ? k12InstitutionContentSchema
        : collegeInstitutionContentSchema;

  const parsed = schema.safeParse(body[schoolType]);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid content payload",
    };
  }

  return {
    success: true,
    categoryData: parsed.data as Record<string, unknown>,
  };
}

export const MANUAL_LOG_ACTIONS = [
  "note",
  "call",
  "whatsapp",
  "visit",
  "follow_up",
] as const;

export const createEnquiryLogSchema = z
  .object({
    enquiryId: z.string().uuid("Invalid enquiry ID"),
    action: z.enum(MANUAL_LOG_ACTIONS).default("note"),
    remark: z.string().trim().min(2, "Remark is required").max(1000),
    nextFollowUpAt: z
      .union([isoDateTimeSchema, z.literal(""), z.null()])
      .optional()
      .transform((v) => (v instanceof Date ? v : null)),
  })
  .strict();