import { z } from "zod";
import {
  cssLengthSchema,
  googleMapsEmbedSchema,
  hexColorSchema,
  optionalUrlSchema,
  optionalWhatsappSchema,
  schoolTypeSchema,
} from "./primitives";

const SCHOOL_PHONE_REGEX = /^[0-9+\-\s()]{10,25}$/;
const emailFormatSchema = z.string().email();

function isValidSchoolPhone(val: string): boolean {
  if (!SCHOOL_PHONE_REGEX.test(val)) return false;
  const digits = val.replace(/\D/g, "").length;
  return digits >= 10 && digits <= 15;
}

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
    summer: z.string().trim().max(80, "Summer timing is too long").optional(),
    winter: z.string().trim().max(80, "Winter timing is too long").optional(),
    office: z.string().trim().max(80, "Office timing is too long").optional(),
  })
  .strict();

export const updateSchoolSettingsSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "School name must be at least 2 characters")
      .max(140, "School name is too long"),
    logoUrl: optionalUrlSchema,
    phone: z
      .string()
      .trim()
      .max(25, "Phone number is too long")
      .refine(
        (v) => v === "" || isValidSchoolPhone(v),
        "Enter a valid 10-digit phone number",
      )
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    email: z
      .string()
      .trim()
      .max(120, "Email is too long")
      .refine(
        (v) => v === "" || emailFormatSchema.safeParse(v).success,
        "Enter a valid email address",
      )
      .optional()
      .nullable()
      .transform((v) => (v ? v.toLowerCase() : null)),
    whatsapp: optionalWhatsappSchema,
    address: z
      .string()
      .trim()
      .max(300, "Address is too long")
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    mapEmbedUrl: googleMapsEmbedSchema.optional(),
    announcementText: z
      .string()
      .trim()
      .max(240, "Announcement bar text must be under 240 characters")
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    timings: schoolTimingsSchema.default({}),
    themeConfig: themeConfigSchema,
    enabledModules: enabledModulesSchema,
  })
  .strict();

/** Derived schema for SettingsSectionSheet (branding, contact, timings) */
export const schoolSettingsFormSchema = updateSchoolSettingsSchema
  .pick({
    name: true,
    logoUrl: true,
    phone: true,
    email: true,
    whatsapp: true,
    address: true,
    mapEmbedUrl: true,
    announcementText: true,
    timings: true,
  })
  .strict();
