import { z } from "zod";
import type { SchoolType } from "@/types/school";
import {
  calendarDateSchema,
  googleMapsEmbedSchema,
  intField,
  optionalIntField,
  optionalStorageKeyOrUrlSchema,
  optionalUrlSchema,
  safeUrlOrPathSchema,
} from "./primitives";

// ==========================================
// SHARED HELPERS
// ==========================================

const SCHOOL_TYPES: readonly SchoolType[] = ["preschool", "k12", "college"];

function hasAtLeastOneUpdateField<T extends { id: string }>(data: T): boolean {
  return Object.entries(data).some(
    ([key, value]) => key !== "id" && value !== undefined,
  );
}

const EMPTY_UPDATE_MESSAGE = "Provide at least one field to update";

const displayOrderUpdateSchema = z
  .union([
    z.number(),
    z
      .string()
      .trim()
      .regex(/^\d+$/, "Enter a valid non-negative number")
      .transform(Number),
  ])
  .pipe(
    z
      .number({ message: "Enter a valid number" })
      .int("Enter a whole number")
      .min(0, "Must be at least 0")
      .max(999, "Must be at most 999"),
  );

const blankOrSafeUrlSchema = z
  .string()
  .trim()
  .max(500, "URL is too long")
  .refine((val) => val === "" || safeUrlOrPathSchema.safeParse(val).success, {
    message: "Must be a valid https:// URL or relative /path",
  });

// ==========================================
// 1. NOTICES & GALLERY
// ==========================================

const noticeBaseFields = {
  title: z
    .string()
    .trim()
    .min(3, "Notice title must be at least 3 characters")
    .max(220, "Notice title is too long"),
  category: z.string().trim().min(1, "Select a category").max(40),
  noticeDate: z.string().trim().min(2, "Notice date is required").max(40),
  attachmentUrl: optionalUrlSchema,
  isPublished: z.boolean(),
};

export const createNoticeSchema = z
  .object({
    title: noticeBaseFields.title,
    category: noticeBaseFields.category.default("General"),
    noticeDate: noticeBaseFields.noticeDate,
    attachmentUrl: noticeBaseFields.attachmentUrl,
    isPublished: noticeBaseFields.isPublished.default(false),
  })
  .strict();

export const updateNoticeSchema = z
  .object({
    id: z.string().uuid("Invalid notice ID"),
    title: noticeBaseFields.title.optional(),
    category: noticeBaseFields.category.optional(),
    noticeDate: noticeBaseFields.noticeDate.optional(),
    attachmentUrl: noticeBaseFields.attachmentUrl.optional(),
    isPublished: noticeBaseFields.isPublished.optional(),
  })
  .strict()
  .refine(hasAtLeastOneUpdateField, { message: EMPTY_UPDATE_MESSAGE });

export const toggleNoticePublishSchema = z
  .object({
    id: z.string().uuid("Invalid notice ID"),
    isPublished: z.boolean(),
  })
  .strict();

const galleryItemBaseFields = {
  title: z
    .string()
    .trim()
    .min(2, "Photo title must be at least 2 characters")
    .max(160, "Photo title is too long"),
  category: z.string().trim().min(1, "Select a category").max(40),
  eventDate: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .transform((v) => (v ? v : null)),
  imageUrl: z
    .string()
    .trim()
    .min(1, "Upload a photo")
    .pipe(safeUrlOrPathSchema),
  isPublished: z.boolean(),
};

export const createGalleryItemSchema = z
  .object({
    title: galleryItemBaseFields.title,
    category: galleryItemBaseFields.category.default("Events"),
    eventDate: galleryItemBaseFields.eventDate.optional(),
    imageUrl: galleryItemBaseFields.imageUrl,
    isPublished: galleryItemBaseFields.isPublished.default(false),
  })
  .strict();

export const updateGalleryItemSchema = z
  .object({
    id: z.string().uuid("Invalid gallery item ID"),
    title: galleryItemBaseFields.title.optional(),
    category: galleryItemBaseFields.category.optional(),
    eventDate: galleryItemBaseFields.eventDate.optional(),
    imageUrl: galleryItemBaseFields.imageUrl.optional(),
    isPublished: galleryItemBaseFields.isPublished.optional(),
  })
  .strict()
  .refine(hasAtLeastOneUpdateField, { message: EMPTY_UPDATE_MESSAGE });

export const toggleGalleryPublishSchema = z
  .object({
    id: z.string().uuid("Invalid gallery item ID"),
    isPublished: z.boolean(),
  })
  .strict();

// ==========================================
// 2. ACHIEVEMENTS & TRANSFER CERTIFICATES
// ==========================================

const achievementBaseFields = {
  groupLabel: z
    .string()
    .trim()
    .min(2, "Enter a group or category")
    .max(80, "Group label is too long"),
  session: z
    .string()
    .trim()
    .min(4, "Enter academic session (e.g. 2025-26)")
    .max(20, "Academic session is too long"),
  studentName: z
    .string()
    .trim()
    .min(2, "Enter student name")
    .max(100, "Student name is too long"),
  scoreOrTitle: z
    .string()
    .trim()
    .min(1, "Enter score or honour")
    .max(100, "Score or honour is too long"),
  rankBadge: z
    .string()
    .trim()
    .max(40, "Rank badge is too long")
    .nullable()
    .optional(),
  imageUrl: optionalUrlSchema,
  isPublished: z.boolean(),
};

export const createAchievementSchema = z
  .object({
    ...achievementBaseFields,
    displayOrder: intField(0, 999, 0),
    isPublished: achievementBaseFields.isPublished.default(false),
  })
  .strict();

export const updateAchievementSchema = z
  .object({
    id: z.string().uuid("Invalid achievement ID"),
    groupLabel: achievementBaseFields.groupLabel.optional(),
    session: achievementBaseFields.session.optional(),
    studentName: achievementBaseFields.studentName.optional(),
    scoreOrTitle: achievementBaseFields.scoreOrTitle.optional(),
    rankBadge: achievementBaseFields.rankBadge,
    imageUrl: achievementBaseFields.imageUrl.optional(),
    displayOrder: displayOrderUpdateSchema.optional(),
    isPublished: achievementBaseFields.isPublished.optional(),
  })
  .strict()
  .refine(hasAtLeastOneUpdateField, { message: EMPTY_UPDATE_MESSAGE });

const tcBaseFields = {
  tcNumber: z
    .string()
    .trim()
    .min(2, "Enter TC number (e.g. TC/2026/001)")
    .max(50, "TC number is too long"),
  admissionNo: z
    .string()
    .trim()
    .min(1, "Enter admission number")
    .max(50, "Admission number is too long"),
  studentName: z
    .string()
    .trim()
    .min(2, "Enter student name")
    .max(100, "Student name is too long"),
  fatherName: z
    .string()
    .trim()
    .min(2, "Enter father's name")
    .max(100, "Father's name is too long"),
  classLastStudied: z
    .string()
    .trim()
    .min(1, "Enter class last studied")
    .max(50, "Class name is too long"),
  issueDate: calendarDateSchema,
  fileUrl: optionalStorageKeyOrUrlSchema,
  isVerified: z.boolean(),
};

export const createTcSchema = z
  .object({
    ...tcBaseFields,
    isVerified: tcBaseFields.isVerified.default(true),
  })
  .strict();

export const updateTcSchema = z
  .object({
    id: z.string().uuid("Invalid TC record ID"),
    tcNumber: tcBaseFields.tcNumber.optional(),
    admissionNo: tcBaseFields.admissionNo.optional(),
    studentName: tcBaseFields.studentName.optional(),
    fatherName: tcBaseFields.fatherName.optional(),
    classLastStudied: tcBaseFields.classLastStudied.optional(),
    issueDate: tcBaseFields.issueDate.optional(),
    fileUrl: tcBaseFields.fileUrl.optional(),
    isVerified: tcBaseFields.isVerified.optional(),
  })
  .strict()
  .refine(hasAtLeastOneUpdateField, { message: EMPTY_UPDATE_MESSAGE });

export const tcVerifySchema = z
  .object({
    tcNumber: z
      .string()
      .trim()
      .min(2, "Enter TC number (e.g. TC/2026/014)")
      .max(50, "TC number is too long"),
    admissionNo: z
      .string()
      .trim()
      .min(1, "Enter admission number")
      .max(50, "Admission number is too long"),
  })
  .strict();

// ==========================================
// 3. MANDATORY DISCLOSURE
// ==========================================

const disclosureDocBaseFields = {
  code: z.string().trim().min(1, "Code is required").max(20),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(200),
  fileUrl: safeUrlOrPathSchema,
  fileSizeLabel: z.string().trim().max(30).nullable().optional(),
};

export const createDisclosureDocSchema = z
  .object({
    ...disclosureDocBaseFields,
    displayOrder: intField(0, 999, 0),
  })
  .strict();

export const updateDisclosureDocSchema = z
  .object({
    id: z.string().uuid("Invalid document ID"),
    code: disclosureDocBaseFields.code.optional(),
    title: disclosureDocBaseFields.title.optional(),
    fileUrl: disclosureDocBaseFields.fileUrl.optional(),
    fileSizeLabel: disclosureDocBaseFields.fileSizeLabel,
    displayOrder: displayOrderUpdateSchema.optional(),
  })
  .strict()
  .refine(hasAtLeastOneUpdateField, { message: EMPTY_UPDATE_MESSAGE });

export const resultRowSchema = z
  .object({
    year: z.string().trim().min(4).max(10),
    registered: intField(0, 100000, 0),
    passed: intField(0, 100000, 0),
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
        principalCount: optionalIntField(0, 50),
        totalTeachers: optionalIntField(0, 5000),
        pgt: optionalIntField(0, 5000),
        tgt: optionalIntField(0, 5000),
        prt: optionalIntField(0, 5000),
        teacherSectionRatio: z.string().trim().max(20).optional(),
        specialEducator: z.string().trim().max(100).optional(),
        counsellor: z.string().trim().max(100).optional(),
      })
      .strict()
      .optional(),
    infrastructure: z
      .object({
        campusAreaSqMtr: z.string().trim().max(80).optional(),
        classroomsCount: z.string().trim().max(160).optional(),
        labsCount: z.string().trim().max(160).optional(),
        internetFacility: z.boolean().optional(),
        girlsToilets: optionalIntField(0, 1000),
        boysToilets: optionalIntField(0, 1000),
        inspectionVideoUrl: blankOrSafeUrlSchema.optional(),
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
// 4. PROGRAMS, FACULTY & ABOUT
// ==========================================

const programBaseFields = {
  category: z.string().trim().min(1, "Category is required").max(60),
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(140),
  eligibility: z.string().trim().max(240).nullable().optional(),
  durationOrAge: z.string().trim().max(100).nullable().optional(),
  feeSummary: z.string().trim().max(160).nullable().optional(),
  intake: z.string().trim().max(60).nullable().optional(),
  description: z.string().trim().max(800).nullable().optional(),
  syllabusUrl: optionalUrlSchema,
  isPublished: z.boolean(),
};

export const createProgramSchema = z
  .object({
    ...programBaseFields,
    category: programBaseFields.category.default("General"),
    displayOrder: intField(0, 999, 0),
    isPublished: programBaseFields.isPublished.default(false),
  })
  .strict();

export const updateProgramSchema = z
  .object({
    id: z.string().uuid("Invalid program ID"),
    category: programBaseFields.category.optional(),
    title: programBaseFields.title.optional(),
    eligibility: programBaseFields.eligibility,
    durationOrAge: programBaseFields.durationOrAge,
    feeSummary: programBaseFields.feeSummary,
    intake: programBaseFields.intake,
    description: programBaseFields.description,
    syllabusUrl: programBaseFields.syllabusUrl.optional(),
    displayOrder: displayOrderUpdateSchema.optional(),
    isPublished: programBaseFields.isPublished.optional(),
  })
  .strict()
  .refine(hasAtLeastOneUpdateField, { message: EMPTY_UPDATE_MESSAGE });

const facultyBaseFields = {
  name: z.string().trim().min(2, "Name is required").max(100),
  designation: z.string().trim().min(2, "Designation is required").max(80),
  department: z.string().trim().max(100).nullable().optional(),
  qualification: z.string().trim().max(160).nullable().optional(),
  experience: z.string().trim().max(60).nullable().optional(),
  photoUrl: optionalUrlSchema,
  bio: z.string().trim().max(1000).nullable().optional(),
  isPublished: z.boolean(),
};

export const createFacultySchema = z
  .object({
    ...facultyBaseFields,
    displayOrder: intField(0, 999, 0),
    isPublished: facultyBaseFields.isPublished.default(false),
  })
  .strict();

export const updateFacultySchema = z
  .object({
    id: z.string().uuid("Invalid faculty ID"),
    name: facultyBaseFields.name.optional(),
    designation: facultyBaseFields.designation.optional(),
    department: facultyBaseFields.department,
    qualification: facultyBaseFields.qualification,
    experience: facultyBaseFields.experience,
    photoUrl: facultyBaseFields.photoUrl.optional(),
    bio: facultyBaseFields.bio,
    displayOrder: displayOrderUpdateSchema.optional(),
    isPublished: facultyBaseFields.isPublished.optional(),
  })
  .strict()
  .refine(hasAtLeastOneUpdateField, { message: EMPTY_UPDATE_MESSAGE });

export const aboutContentSchema = z
  .object({
    history: z
      .string()
      .trim()
      .max(2500, "History must be under 2500 characters")
      .optional(),
    vision: z
      .string()
      .trim()
      .max(1000, "Vision must be under 1000 characters")
      .optional(),
    mission: z
      .string()
      .trim()
      .max(1000, "Mission must be under 1000 characters")
      .optional(),
    principalName: z.string().trim().max(120).optional(),
    principalTitle: z.string().trim().max(80).optional(),
    principalPhotoUrl: blankOrSafeUrlSchema.optional(),
    principalMessage: z
      .string()
      .trim()
      .max(2500, "Message must be under 2500 characters")
      .optional(),
  })
  .strict();

export const updateAboutSchema = z
  .object({
    about: aboutContentSchema,
  })
  .strict();

// ==========================================
// 5. INSTITUTION CONTENT (CAMPUS LIFE)
// ==========================================

export const k12InstitutionContentSchema = z
  .object({
    boardName: z.string().trim().max(100).optional(),
    affiliationNumber: z.string().trim().max(60).optional(),
    curriculumOverview: z.string().trim().max(1000).optional(),
    academicCalendarUrl: blankOrSafeUrlSchema.optional(),
    examScheduleUrl: blankOrSafeUrlSchema.optional(),
    handbookUrl: blankOrSafeUrlSchema.optional(),
    reportCardNote: z.string().trim().max(400).optional(),
    transportRoutes: z
      .array(
        z
          .object({
            routeName: z.string().trim().min(1, "Enter route name").max(100),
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
            name: z.string().trim().min(1, "Enter facility name").max(100),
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
            name: z.string().trim().min(1, "Enter name").max(100),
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
    holidayCalendarUrl: blankOrSafeUrlSchema.optional(),
    ageCriteria: z
      .array(
        z
          .object({
            programName: z
              .string()
              .trim()
              .min(1, "Enter programme name")
              .max(80),
            minMonths: intField(6, 120, 24),
            maxMonths: intField(6, 120, 36),
          })
          .strict()
          .refine((v) => v.minMonths <= v.maxMonths, {
            path: ["maxMonths"],
            message: "Minimum age cannot exceed maximum age",
          }),
      )
      .max(10)
      .optional(),
    parentTestimonials: z
      .array(
        z
          .object({
            parentName: z.string().trim().min(1, "Enter parent name").max(100),
            childProgram: z.string().trim().max(80).optional(),
            quote: z.string().trim().min(5, "Enter parent feedback").max(400),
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
    prospectusUrl: blankOrSafeUrlSchema.optional(),
    academicCalendarUrl: blankOrSafeUrlSchema.optional(),
    placementOverview: z.string().trim().max(800).optional(),
    scholarshipInfo: z.string().trim().max(800).optional(),
    placementStats: z
      .array(
        z
          .object({
            label: z.string().trim().min(1, "Enter metric label").max(80),
            value: z.string().trim().min(1, "Enter value").max(60),
          })
          .strict(),
      )
      .max(10)
      .optional(),
    topRecruiters: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
    facilities: z
      .array(
        z
          .object({
            name: z.string().trim().min(1, "Enter facility name").max(100),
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
            name: z.string().trim().min(1, "Enter department name").max(100),
            hodName: z.string().trim().max(100).optional(),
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
            title: z.string().trim().min(1, "Enter title").max(160),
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
            name: z.string().trim().min(1, "Enter name").max(100),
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
            name: z.string().trim().min(1, "Enter committee name").max(120),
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
            title: z.string().trim().min(1, "Enter document title").max(140),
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
    mapEmbedUrl: googleMapsEmbedSchema.optional(),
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
  if (!SCHOOL_TYPES.includes(schoolType)) {
    return { success: false, message: "Invalid school type" };
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return { success: false, message: "Invalid content payload" };
  }

  const body = rawBody as Record<string, unknown>;
  const unrelatedKeys = SCHOOL_TYPES.filter(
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

  if (
    !Object.prototype.hasOwnProperty.call(body, schoolType) ||
    body[schoolType] === undefined
  ) {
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
