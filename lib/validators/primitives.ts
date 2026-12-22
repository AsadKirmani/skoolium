import { z } from "zod";

export const schoolTypeSchema = z.enum(["preschool", "k12", "college"]);

export function isValidCalendarDate(val: string): boolean {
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

export const calendarDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date (YYYY-MM-DD)")
  .refine(isValidCalendarDate, "Enter a valid calendar date");

export const optionalCalendarDateSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || isValidCalendarDate(val),
    "Pick a valid date (YYYY-MM-DD)",
  )
  .optional()
  .nullable()
  .transform((val) => (val ? val : null));

export const dobSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date of birth (YYYY-MM-DD)")
  .refine(isValidCalendarDate, "Enter a valid calendar date of birth");

export function intField(min = 0, max = 999, defaultValue = 0) {
  return z
    .union([z.number(), z.string(), z.undefined()])
    .transform((val) => {
      if (val === undefined) return defaultValue;
      if (typeof val === "string") {
        const trimmed = val.trim();
        return trimmed === "" ? defaultValue : Number(trimmed);
      }
      return val;
    })
    .pipe(
      z
        .number({ message: "Enter a valid number" })
        .int("Enter a whole number")
        .min(min, `Must be at least ${min}`)
        .max(max, `Must be at most ${max}`),
    );
}

export function optionalIntField(min = 0, max = 100000) {
  return z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === undefined) return undefined;
      if (val === null) return null;
      if (typeof val === "string") {
        const trimmed = val.trim();
        return trimmed === "" ? null : Number(trimmed);
      }
      return val;
    })
    .pipe(
      z
        .number({ message: "Enter a valid number" })
        .int("Enter a whole number")
        .min(min, `Must be at least ${min}`)
        .max(max, `Must be at most ${max}`)
        .nullable()
        .optional(),
    );
}

export const hexColorSchema = z
  .string()
  .trim()
  .regex(
    /^#[0-9a-fA-F]{6}$/,
    "Must be a valid 6-digit hex color (e.g. #112b4f)",
  );

export const cssLengthSchema = z
  .string()
  .trim()
  .regex(
    /^\d+(\.\d+)?(rem|px|em)$/,
    "Must be a valid CSS length like 1rem or 0.375rem",
  );

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid 10-digit phone number")
  .refine((v) => {
    const digits = v.replace(/\D/g, "").length;
    return digits >= 10 && digits <= 15;
  }, "Enter a valid 10-digit phone number");

export const optionalWhatsappSchema = z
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
  .transform((v) => (v ? v : null));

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

export const optionalUrlSchema = safeUrlOrPathSchema
  .optional()
  .or(z.literal(""))
  .nullable()
  .transform((v) => (v ? v : null));

/** Allows either a public https:// URL, relative /path, or private R2 object key (e.g. TC PDFs) */
export const optionalStorageKeyOrUrlSchema = z
  .string()
  .trim()
  .max(500, "File reference is too long")
  .refine((val) => !/[\r\n\0]/.test(val), "Invalid file reference")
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

export const googleMapsEmbedSchema = z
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

export const postgresUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => /^postgres(ql)?:\/\/.+/i.test(val),
    "Enter a valid PostgreSQL connection URL (postgresql://...)",
  );

export const optionalPostgresUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^postgres(ql)?:\/\/.+/i.test(val),
    "Enter a valid PostgreSQL connection URL (postgresql://...)",
  );

export const deleteByIdSchema = z
  .object({
    id: z.string().uuid("Invalid ID"),
  })
  .strict();
