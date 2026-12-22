import { z } from "zod";
import { normalizeDomainHost } from "@/lib/url-helpers";
import {
  optionalPostgresUrlSchema,
  postgresUrlSchema,
  schoolTypeSchema,
} from "./primitives";

export const STAFF_ROLES = [
  "school_admin",
  "cms_manager",
  "crm_manager",
] as const;

export const PROVISIONING_STATUSES = [
  "active",
  "pending",
  "suspended",
] as const;

export const loginSchema = z
  .object({
    email: z.string().trim().email("Enter a valid work email address"),
    password: z.string().min(1, "Enter your password"),
  })
  .strict();

export const createStaffSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name is too long"),
    email: z.string().trim().email("Enter a valid email address").max(120),
    password: z
      .string()
      .min(10, "Password must be at least 10 characters")
      .max(128, "Password is too long"),
    role: z.enum(STAFF_ROLES, { message: "Select a staff role" }),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(10, "Password must be at least 10 characters")
      .max(128, "Password is too long"),
  })
  .strict();

export const onboardSchoolSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "School name must be at least 2 characters")
      .max(120, "School name is too long"),
    slug: z
      .string()
      .trim()
      .min(2, "Subdomain slug must be at least 2 characters")
      .max(50, "Subdomain slug is too long")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Use lowercase letters, numbers, and hyphens only",
      ),
    schoolType: schoolTypeSchema,
    customDomain: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || Boolean(normalizeDomainHost(val)),
        "Enter a valid domain (e.g. stxaviers.in)",
      ),
    adminName: z
      .string()
      .trim()
      .min(2, "Admin name must be at least 2 characters")
      .max(100, "Admin name is too long"),
    adminEmail: z.string().trim().email("Enter a valid admin email address"),
    adminPassword: z
      .string()
      .min(10, "Initial password must be at least 10 characters")
      .max(128, "Password is too long"),
    tenantDatabaseUrl: optionalPostgresUrlSchema,
  })
  .strict();

export function buildTenantDbSchema(requireUrl: boolean) {
  return z
    .object({
      tenantDatabaseUrl: requireUrl
        ? postgresUrlSchema.refine(
            (v) => v.length > 0,
            "Tenant Database URL is required to activate a pending school",
          )
        : optionalPostgresUrlSchema,
      provisioningStatus: z.enum(PROVISIONING_STATUSES),
    })
    .strict();
}

export const customDomainSchema = z
  .object({
    domainInput: z
      .string()
      .trim()
      .min(1, "Enter a custom domain (e.g. stxaviers.in)")
      .refine(
        (val) => Boolean(normalizeDomainHost(val)),
        "Enter a valid custom domain without https:// (e.g. stxaviers.in)",
      ),
  })
  .strict();