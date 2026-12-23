import { describe, expect, it } from "vitest";
import type { UserRole } from "@/lib/auth";
import {
  hasPermission,
  ROLE_PERMISSIONS,
  type Permission,
} from "@/lib/permissions";

const PLATFORM_PERMS: Permission[] = [
  "platform.schools.provision",
  "platform.schools.change_type",
  "platform.schools.manage_modules",
];

const SCHOOL_PERMS: Permission[] = [
  "school.profile.edit",
  "school.users.manage",
];

const CMS_VIEW_PERMS: Permission[] = ["cms.content.view"];
const CMS_MUTATION_PERMS: Permission[] = [
  "cms.content.write",
  "cms.content.publish",
  "cms.content.delete",
];
const CMS_PERMS: Permission[] = [...CMS_VIEW_PERMS, ...CMS_MUTATION_PERMS];

const CRM_VIEW_PERMS: Permission[] = ["crm.enquiries.view_all"];
const CRM_MUTATION_PERMS: Permission[] = [
  "crm.enquiries.create",
  "crm.enquiries.update",
  "crm.enquiries.assign",
  "crm.enquiries.export",
  "crm.stages.manage",
];
const CRM_PERMS: Permission[] = [...CRM_VIEW_PERMS, ...CRM_MUTATION_PERMS];

const ALL_PERMS: Permission[] = [
  ...PLATFORM_PERMS,
  ...SCHOOL_PERMS,
  ...CMS_PERMS,
  ...CRM_PERMS,
];

describe("hasPermission", () => {
  describe("super_admin", () => {
    it.each([
      ...PLATFORM_PERMS,
      ...SCHOOL_PERMS,
      ...CMS_VIEW_PERMS,
      ...CRM_VIEW_PERMS,
    ])(
      "allows platform, school, and view-only analytics permission %s",
      (perm) => {
        expect(hasPermission("super_admin", perm)).toBe(true);
      },
    );

    it.each([...CMS_MUTATION_PERMS, ...CRM_MUTATION_PERMS])(
      "denies CMS/CRM mutation permission %s",
      (perm) => {
        expect(hasPermission("super_admin", perm)).toBe(false);
      },
    );
  });
  describe("school_admin", () => {
    it.each(PLATFORM_PERMS)("denies platform permission %s", (perm) => {
      expect(hasPermission("school_admin", perm)).toBe(false);
    });
    it.each(SCHOOL_PERMS)("owns all tenant permission %s", (perm) => {
      expect(hasPermission("school_admin", perm)).toBe(true);
    });
    it.each(CMS_PERMS)("owns cms permission %s", (perm) => {
      expect(hasPermission("school_admin", perm)).toBe(true);
    });
    it.each(CRM_PERMS)("owns crm permission %s", (perm) => {
      expect(hasPermission("school_admin", perm)).toBe(true);
    });
  });
  describe("cms_manager", () => {
    it.each(PLATFORM_PERMS)("denies platform permission %s", (perm) => {
      expect(hasPermission("cms_manager", perm)).toBe(false);
    });
    it.each(SCHOOL_PERMS)("denies all tenant permission %s", (perm) => {
      expect(hasPermission("cms_manager", perm)).toBe(false);
    });
    it.each(CMS_PERMS)("owns cms permission %s", (perm) => {
      expect(hasPermission("cms_manager", perm)).toBe(true);
    });
    it.each(CRM_PERMS)("denies crm permission %s", (perm) => {
      expect(hasPermission("cms_manager", perm)).toBe(false);
    });
  });
  describe("crm_manager", () => {
    it.each(PLATFORM_PERMS)("denies platform permission %s", (perm) => {
      expect(hasPermission("crm_manager", perm)).toBe(false);
    });
    it.each(SCHOOL_PERMS)("denies all tenant permission %s", (perm) => {
      expect(hasPermission("crm_manager", perm)).toBe(false);
    });
    it.each(CMS_PERMS)("denies cms permission %s", (perm) => {
      expect(hasPermission("crm_manager", perm)).toBe(false);
    });
    it.each(CRM_PERMS)("owns crm permission %s", (perm) => {
      expect(hasPermission("crm_manager", perm)).toBe(true);
    });
  });
  describe("fail-closed edge cases", () => {
    it.each(["teacher", "student", "", "ADMIN"])(
      "returns false for unknown role %j",
      (unknownRole) => {
        expect(hasPermission(unknownRole as UserRole, "cms.content.view")).toBe(
          false,
        );
      },
    );

    it.each([null, undefined])(
      "returns false for nullish role %s without throwing",
      (nullishRole) => {
        expect(
          hasPermission(nullishRole as unknown as UserRole, "cms.content.view"),
        ).toBe(false);
      },
    );

    it("returns false for an unknown permission even for super_admin", () => {
      expect(
        hasPermission("super_admin", "erp.fees.collect" as Permission),
      ).toBe(false);
    });
  });
  describe("ROLE_PERMISSIONS invariants", () => {
    it("defines exactly the 4 expected roles", () => {
      expect(Object.keys(ROLE_PERMISSIONS).sort()).toEqual([
        "cms_manager",
        "crm_manager",
        "school_admin",
        "super_admin",
      ]);
    });

    it("keeps ALL_PERMS in sync with all permissions assigned across roles", () => {
      const assigned = new Set<Permission>();
      for (const perms of Object.values(ROLE_PERMISSIONS)) {
        for (const perm of perms) {
          assigned.add(perm);
        }
      }
      expect(Array.from(assigned).sort()).toEqual([...ALL_PERMS].sort());
    });

    it("restricts super_admin to view-only access for CMS and CRM", () => {
      for (const perm of [...CMS_MUTATION_PERMS, ...CRM_MUTATION_PERMS]) {
        expect(ROLE_PERMISSIONS.super_admin.has(perm)).toBe(false);
      }
    });
  });
});
