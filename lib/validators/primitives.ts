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
    .union([z.number(), z.string()])
    .transform((val) => {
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
    )
    .default(defaultValue);
}

export function optionalIntField(min = 0, max = 100000) {
  return z
    .union([z.number(), z.string(), z.null()])
    .transform((val) => {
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
        .nullable(),
    )
    .optional();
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

const PHONE_REGEX = /^[0-9+\-\s]{10,15}$/;

function isValidPhoneNumber(val: string): boolean {
  if (!PHONE_REGEX.test(val)) return false;
  const digits = val.replace(/\D/g, "").length;
  return digits >= 10 && digits <= 15;
}

export const indianPhoneSchema = z
  .string()
  .trim()
  .refine(isValidPhoneNumber, "Enter a valid 10-digit phone number");

export const optionalWhatsappSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || isValidPhoneNumber(v),
    "Enter a valid 10-digit WhatsApp number",
  )
  .optional()
  .nullable()
  .transform((v) => (v ? v : null));

function isSafeUrlOrPath(val: string): boolean {
  if (!val || /[\r\n\0]/.test(val)) return false;
  if (val.startsWith("/")) {
    return !val.startsWith("//") && !val.startsWith("/\\");
  }
  try {
    return new URL(val).protocol === "https:";
  } catch {
    return false;
  }
}


export const safeUrlOrPathSchema = z
  .string()
  .trim()
  .max(500, "URL is too long")
  .refine(isSafeUrlOrPath, {
    message: "Must be a valid https:// URL or relative /path",
  });

export const optionalUrlSchema = z
  .string()
  .trim()
  .max(500, "URL is too long")
  .refine((val) => val === "" || isSafeUrlOrPath(val), {
    message: "Must be a valid https:// URL or relative /path",
  })
  .optional()
  .nullable()
  .transform((v) => (v ? v : null));

const PRIVATE_STORAGE_KEY_REGEX =
  /^[a-zA-Z0-9][a-zA-Z0-9._-]*(?:\/[a-zA-Z0-9._-]+)*$/;

function hasControlOrBackslash(val: string): boolean {
  for (let i = 0; i < val.length; i++) {
    const code = val.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

function hasEncodedTraversalSegment(path: string): boolean {
  const cleanPath = path.split(/[?#]/, 1)[0];
  return cleanPath
    .split("/")
    .some((segment) => segment.replace(/%2e/gi, ".") === "..");
}

function isValidStorageKeyOrUrl(val: string): boolean {
  if (val === "") return true;
  if (hasControlOrBackslash(val)) return false;

  if (val.startsWith("/")) {
    if (val.startsWith("//")) return false;
    return !hasEncodedTraversalSegment(val);
  }

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(val)) {
    try {
      return new URL(val).protocol === "https:";
    } catch {
      return false;
    }
  }

  if (!PRIVATE_STORAGE_KEY_REGEX.test(val)) return false;
  return !val.split("/").some((segment) => segment === "." || segment === "..");
}

/** Allows either a public https:// URL, relative /path, or private R2 object key (e.g. TC PDFs) */
export const optionalStorageKeyOrUrlSchema = z
  .string()
  .trim()
  .max(500, "File reference is too long")
  .refine(
    isValidStorageKeyOrUrl,
    "Must be a valid https:// URL, relative /path, or storage object key",
  )
  .optional()
  .nullable()
  .transform((v) => (v ? v : null));

const IFRAME_TAG_REGEX = /^<iframe\b([^>]*)>\s*<\/iframe>$/i;
const IFRAME_SRC_ATTR_REGEX = /(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

function isValidGoogleMapsUrl(parsed: URL, mode: "iframe" | "direct"): boolean {
  if (
    parsed.protocol !== "https:" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.port !== ""
  ) {
    return false;
  }

  const { hostname, pathname } = parsed;

  if (mode === "iframe") {
    return (
      (hostname === "www.google.com" && pathname.startsWith("/maps/embed")) ||
      (hostname === "maps.google.com" && pathname.startsWith("/maps"))
    );
  }

  if (hostname === "maps.app.goo.gl") {
    return pathname.length > 1;
  }
  if (hostname === "goo.gl") {
    return pathname.startsWith("/maps/");
  }
  if (hostname === "google.com" || hostname === "www.google.com") {
    return pathname === "/maps" || pathname.startsWith("/maps/");
  }
  if (hostname === "maps.google.com") {
    return (
      pathname === "/" || pathname === "/maps" || pathname.startsWith("/maps/")
    );
  }

  return false;
}

function isValidGoogleMapsEmbed(val: string): boolean {
  if (val === "") return true;

  const iframeMatch = val.match(IFRAME_TAG_REGEX);
  if (iframeMatch) {
    const attrs = iframeMatch[1];
    const srcMatches = Array.from(attrs.matchAll(IFRAME_SRC_ATTR_REGEX));
    if (srcMatches.length !== 1) return false;

    const target = (srcMatches[0][1] ?? srcMatches[0][2] ?? "").trim();
    if (!target || hasControlOrBackslash(target) || /\s/.test(target)) {
      return false;
    }

    try {
      return isValidGoogleMapsUrl(new URL(target), "iframe");
    } catch {
      return false;
    }
  }

  if (hasControlOrBackslash(val) || /[\s<>]/.test(val)) return false;

  try {
    return isValidGoogleMapsUrl(new URL(val), "direct");
  } catch {
    return false;
  }
}

export const googleMapsEmbedSchema = z
  .string()
  .trim()
  .max(1500, "Location or map link is too long")
  .refine(isValidGoogleMapsEmbed, {
    message:
      "Paste a valid Google Maps share link (maps.app.goo.gl) or Embed code",
  });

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
