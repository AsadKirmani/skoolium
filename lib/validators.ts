import { z } from "zod";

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

const safeUrlOrPathSchema = z
  .string()
  .trim()
  .max(500, "URL is too long")
  .refine(
    (val) => {
      if (val.startsWith("/")) return !val.startsWith("//");
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http(s) URL or relative /path" },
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
    font_heading: z.string().trim().min(1).max(60),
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
    marquee: z.boolean(),
    achievements: z.boolean(),
    mandatoryDisclosure: z.boolean(),
    tcVerification: z.boolean(),
    videoGallery: z.boolean(),
    admissionCrm: z.boolean(),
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
    marqueeText: z
      .string()
      .trim()
      .max(240)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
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
    attachmentUrl: safeUrlOrPathSchema.optional().or(z.literal("")).nullable(),
    isPublished: z.boolean().default(true),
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
  })
  .strict();

// ==========================================
// 3. PUBLIC ADMISSION ENQUIRY
// ==========================================

export const publicEnquirySchema = z
  .object({
    schoolId: z.string().uuid("Invalid school reference"),
    studentName: z.string().trim().min(2, "Student name is required").max(100),
    parentName: z
      .string()
      .trim()
      .min(2, "Parent/Guardian name is required")
      .max(100),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid 10-digit phone number"),
    classApplyingFor: z.string().trim().min(1, "Please enter a class").max(40),
    notes: z.string().trim().max(500).optional().or(z.literal("")),
    website: z.string().max(100).optional(),
  })
  .strict();

const safeFileUrl = z
  .string()
  .trim()
  .min(1, "Document URL is required")
  .refine(
    (val) => val.startsWith("https://") || val.startsWith("/"),
    "URL must start with https:// or /",
  );

export const createDisclosureDocSchema = z.object({
  code: z.string().trim().min(1, "Code is required").max(20),
  title: z.string().trim().min(3, "Title is required").max(200),
  fileUrl: safeFileUrl,
  fileSizeLabel: z.string().trim().max(30).optional().nullable(),
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const updateDisclosureDocSchema = createDisclosureDocSchema
  .partial()
  .extend({
    id: z.string().uuid("Invalid document ID"),
  });
const resultRowSchema = z.object({
  year: z.string().trim().min(4).max(10),
  registered: z.coerce.number().int().min(0),
  passed: z.coerce.number().int().min(0),
  passPercentage: z.string().trim().max(10),
});

export const disclosureInfoSchema = z.object({
  general: z
    .object({
      affiliationNo: z.string().trim().max(50).optional(),
      schoolCode: z.string().trim().max(50).optional(),
      principalName: z.string().trim().max(100).optional(),
      principalQualification: z.string().trim().max(120).optional(),
    })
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
    .optional(),
  infrastructure: z
    .object({
      campusAreaSqMtr: z.string().trim().max(50).optional(),
      classroomsCount: z.string().trim().max(50).optional(),
      labsCount: z.string().trim().max(50).optional(),
      internetFacility: z.boolean().optional(),
      girlsToilets: z.coerce.number().int().min(0).optional(),
      boysToilets: z.coerce.number().int().min(0).optional(),
      inspectionVideoUrl: z.string().trim().max(300).optional(),
    })
    .optional(),
  academics: z
    .object({
      classXResults: z.array(resultRowSchema).optional(),
      classXIIResults: z.array(resultRowSchema).optional(),
    })
    .optional(),
});
