import { describe, expect, it } from "vitest";

import {
  buildTenantDbSchema,
  createStaffSchema,
  customDomainSchema,
  loginSchema,
  onboardSchoolSchema,
  PROVISIONING_STATUSES,
  resetPasswordSchema,
  STAFF_ROLES,
} from "@/lib/validators/auth";

const VALID_ONBOARD_PAYLOAD = {
  name: "Green Valley Public School",
  slug: "green-valley",
  schoolType: "k12" as const,
  customDomain: "",
  adminName: "Anita Sharma",
  adminEmail: "  Admin@GreenValley.IN  ",
  adminPassword: "StrongPassword123",
  tenantDatabaseUrl: "",
};

// ==========================================
// 2. AUTH & ONBOARDING VALIDATORS
// ==========================================

describe("loginSchema, createStaffSchema, and resetPasswordSchema", () => {
  it("lowercases login email, preserves password spaces, and bounds password length", () => {
    const parsed = loginSchema.safeParse({
      email: "  Admin@School.IN  ",
      password: " MyPass123 ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("admin@school.in");
      expect(parsed.data.password).toBe(" MyPass123 ");
    }

    expect(
      loginSchema.safeParse({ email: "admin@school.in", password: "" }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({
        email: "admin@school.in",
        password: "a".repeat(129),
      }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({
        email: "admin@school.in",
        password: "valid",
        extra: true,
      }).success,
    ).toBe(false);
  });

  it("allows only STAFF_ROLES and blocks super_admin escalation", () => {
    for (const role of STAFF_ROLES) {
      const result = createStaffSchema.safeParse({
        name: "Staff Member",
        email: "  STAFF@School.IN ",
        password: "ValidPassword123",
        role,
      });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.email).toBe("staff@school.in");
    }

    expect(
      createStaffSchema.safeParse({
        name: "Escalated User",
        email: "boss@school.in",
        password: "ValidPassword123",
        role: "super_admin",
      }).success,
    ).toBe(false);
  });

  it("enforces password length bounds and rejects whitespace-only passwords", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "a".repeat(9) }).success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({ password: "a".repeat(10) }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({ password: "a".repeat(128) }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({ password: "a".repeat(129) }).success,
    ).toBe(false);

    const spacesOnly = resetPasswordSchema.safeParse({
      password: "          ",
    });
    expect(spacesOnly.success).toBe(false);
    if (!spacesOnly.success) {
      expect(spacesOnly.error.issues[0]?.message).toBe(
        "Password cannot be only spaces",
      );
    }
  });
});

describe("onboardSchoolSchema, buildTenantDbSchema, and customDomainSchema", () => {
  it("lowercases adminEmail and customDomain on valid onboard payloads", () => {
    const parsed = onboardSchoolSchema.safeParse({
      ...VALID_ONBOARD_PAYLOAD,
      customDomain: "  StXaviers.IN  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.customDomain).toBe("stxaviers.in");
      expect(parsed.data.adminEmail).toBe("admin@greenvalley.in");
    }
  });

  it.each(["green-valley", "dps2026", "ab", "a".repeat(50)])(
    "accepts valid slug %s",
    (slug) => {
      expect(
        onboardSchoolSchema.safeParse({ ...VALID_ONBOARD_PAYLOAD, slug })
          .success,
      ).toBe(true);
    },
  );

  it.each([
    "Green-Valley",
    "-abc",
    "abc-",
    "a--b",
    "school_1",
    "a",
    "a".repeat(51),
  ])("rejects invalid slug %s", (slug) => {
    expect(
      onboardSchoolSchema.safeParse({ ...VALID_ONBOARD_PAYLOAD, slug }).success,
    ).toBe(false);
  });

  it("rejects whitespace-only adminPassword and invalid tenantDatabaseUrl/domain", () => {
    const badPass = onboardSchoolSchema.safeParse({
      ...VALID_ONBOARD_PAYLOAD,
      adminPassword: "          ",
    });
    expect(badPass.success).toBe(false);
    if (!badPass.success) {
      expect(badPass.error.issues[0]?.message).toBe(
        "Initial password cannot be only spaces",
      );
    }

    expect(
      onboardSchoolSchema.safeParse({
        ...VALID_ONBOARD_PAYLOAD,
        customDomain: "https://stxaviers.in",
      }).success,
    ).toBe(false);
    expect(
      onboardSchoolSchema.safeParse({
        ...VALID_ONBOARD_PAYLOAD,
        tenantDatabaseUrl: "mysql://user:pass@host/db",
      }).success,
    ).toBe(false);
  });

  it("enforces required URL message in buildTenantDbSchema(true) and allows blank when false", () => {
    const strictSchema = buildTenantDbSchema(true);
    const optionalSchema = buildTenantDbSchema(false);

    for (const emptyUrl of ["", "   "]) {
      const missing = strictSchema.safeParse({
        tenantDatabaseUrl: emptyUrl,
        provisioningStatus: "active",
      });
      expect(missing.success).toBe(false);
      if (!missing.success) {
        expect(missing.error.issues[0]?.message).toBe(
          "Tenant Database URL is required to activate a pending school",
        );
      }
    }

    expect(
      strictSchema.safeParse({
        tenantDatabaseUrl: "mysql://user:pass@host/db",
        provisioningStatus: "active",
      }).success,
    ).toBe(false);
    expect(
      strictSchema.safeParse({
        tenantDatabaseUrl: "postgresql://user:pass@host:5432/db",
        provisioningStatus: "active",
      }).success,
    ).toBe(true);

    for (const status of PROVISIONING_STATUSES) {
      expect(
        optionalSchema.safeParse({
          tenantDatabaseUrl: "",
          provisioningStatus: status,
        }).success,
      ).toBe(true);
    }

    expect(
      optionalSchema.safeParse({
        tenantDatabaseUrl: "",
        provisioningStatus: "deleted",
      }).success,
    ).toBe(false);
  });

  it("lowercases valid customDomainSchema values and rejects schemes, paths, ports, and localhost", () => {
    const valid = customDomainSchema.safeParse({
      domainInput: "  StXaviers.IN  ",
    });
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data.domainInput).toBe("stxaviers.in");

    for (const bad of [
      "",
      "   ",
      "https://stxaviers.in",
      "stxaviers.in/about",
      "stxaviers.in:3000",
      "localhost",
      "127.0.0.1",
      "not a domain",
    ]) {
      expect(customDomainSchema.safeParse({ domainInput: bad }).success).toBe(
        false,
      );
    }
  });
});
