import { z } from "zod";
import { isValidCustomDomain } from "@/lib/url-helpers";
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

const newPasswordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(128, "Password is too long")
  .refine((val) => val.trim().length > 0, "Password cannot be only spaces");

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Enter a valid work email address")
      .max(120, "Email is too long")
      .toLowerCase(),
    password: z
      .string()
      .min(1, "Enter your password")
      .max(128, "Password is too long"),
  })
  .strict();

export const createStaffSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name is too long"),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .max(120, "Email is too long")
      .toLowerCase(),
    password: newPasswordSchema,
    role: z.enum(STAFF_ROLES, { message: "Select a staff role" }),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    password: newPasswordSchema,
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
      .max(253, "Domain is too long")
      .refine(
        (val) => val === "" || isValidCustomDomain(val),
        "Enter a valid domain (e.g. stxaviers.in)",
      )
      .transform((val) => val.toLowerCase()),
    adminName: z
      .string()
      .trim()
      .min(2, "Admin name must be at least 2 characters")
      .max(100, "Admin name is too long"),
    adminEmail: z
      .string()
      .trim()
      .email("Enter a valid admin email address")
      .max(120, "Email is too long")
      .toLowerCase(),
    adminPassword: z
      .string()
      .min(10, "Initial password must be at least 10 characters")
      .max(128, "Password is too long")
      .refine(
        (val) => val.trim().length > 0,
        "Initial password cannot be only spaces",
      ),
    tenantDatabaseUrl: optionalPostgresUrlSchema,
  })
  .strict();

export function buildTenantDbSchema(requireUrl: boolean) {
  return z
    .object({
      tenantDatabaseUrl: requireUrl
        ? z
            .string()
            .trim()
            .min(
              1,
              "Tenant Database URL is required to activate a pending school",
            )
            .pipe(postgresUrlSchema)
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
      .max(253, "Domain is too long")
      .refine(
        (val) => isValidCustomDomain(val),
        "Enter a valid custom domain without https:// (e.g. stxaviers.in)",
      )
      .transform((val) => val.toLowerCase()),
  })
  .strict();
