import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionPayload } from "@/lib/auth";

const hoisted = vi.hoisted(() => {
  class MockTenantResolutionError extends Error {
    constructor(
      message: string,
      public readonly statusCode: number,
    ) {
      super(message);
      this.name = "TenantResolutionError";
    }
  }

  return {
    TenantResolutionError: MockTenantResolutionError,
    getSessionMock: vi.fn<() => Promise<SessionPayload | null>>(),
    resolveTenantBySchoolIdMock: vi.fn(),
    getSchoolWithTenantDbMock: vi.fn(),
    resolvePublicTenantFromRequestMock: vi.fn(),
    notFoundMock: vi.fn(() => {
      throw new Error("NEXT_NOT_FOUND");
    }),
    redirectMock: vi.fn((url: string) => {
      throw new Error(`NEXT_REDIRECT:${url}`);
    }),
  };
});

vi.mock("next/navigation", () => ({
  notFound: hoisted.notFoundMock,
  redirect: hoisted.redirectMock,
}));

vi.mock("@/lib/auth", () => ({
  getSession: hoisted.getSessionMock,
}));

vi.mock("@/lib/prisma/resolver", () => ({
  resolveTenantBySchoolId: hoisted.resolveTenantBySchoolIdMock,
  TenantResolutionError: hoisted.TenantResolutionError,
}));

vi.mock("@/lib/tenant", () => ({
  getSchoolWithTenantDb: hoisted.getSchoolWithTenantDbMock,
  resolvePublicTenantFromRequest: hoisted.resolvePublicTenantFromRequestMock,
}));

import {
  requireAdmin,
  requireAdminPage,
  requirePublicPage,
  requirePublicTenant,
  requireSuperAdminPage,
} from "@/lib/guards";

const TENANT_DB_STUB = { tenantClient: true };

const PRESCHOOL_RESOLVED = {
  school: {
    id: "school-1",
    isActive: true,
    schoolType: "preschool" as const,
    enabledModules: {
      programs: false,
      tcVerification: true,
      achievements: true,
      marquee: true,
    },
  },
  tenantDb: TENANT_DB_STUB,
};

function makeSession(overrides?: Partial<SessionPayload>): SessionPayload {
  return {
    userId: "user-1",
    schoolId: "school-1",
    schoolType: "preschool",
    role: "school_admin",
    name: "Anita",
    email: "anita@school.in",
    ...overrides,
  };
}

describe("requireAdmin", () => {
  beforeEach(() => {
    hoisted.getSessionMock.mockReset();
    hoisted.resolveTenantBySchoolIdMock.mockReset();
    hoisted.getSchoolWithTenantDbMock.mockReset();
    hoisted.resolvePublicTenantFromRequestMock.mockReset();
    hoisted.notFoundMock.mockClear();
    hoisted.redirectMock.mockClear();
  });

  it("returns 401 when unauthenticated", async () => {
    hoisted.getSessionMock.mockResolvedValueOnce(null);
    const res = await requireAdmin({ permission: "cms.content.view" });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.response.status).toBe(401);
      await expect(res.response.json()).resolves.toEqual({
        error: "Unauthorized",
      });
    }
  });

  it("enforces least-privilege RBAC for super_admin, cms_manager, crm_manager, and school_admin", async () => {
    const deniedCases: Array<
      [SessionPayload["role"], Parameters<typeof requireAdmin>[0]]
    > = [
      ["super_admin", { permission: "cms.content.write" }],
      ["super_admin", { permission: "crm.enquiries.export" }],
      ["super_admin", { permission: "crm.stages.manage" }],
      ["cms_manager", { permission: "crm.enquiries.view_all" }],
      ["crm_manager", { permission: "cms.content.write" }],
      ["school_admin", { permission: "platform.schools.change_type" }],
      ["cms_manager", { roles: ["school_admin"] }],
    ];

    for (const [role, opts] of deniedCases) {
      hoisted.getSessionMock.mockResolvedValueOnce(
        makeSession({
          role,
          schoolId: role === "super_admin" ? null : "school-1",
        }),
      );
      const res = await requireAdmin(opts);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.response.status).toBe(403);
    }

    // super_admin allowed on platform and view-only CMS/CRM without resolving tenant DB
    for (const perm of [
      "platform.schools.provision",
      "cms.content.view",
      "crm.enquiries.view_all",
    ] as const) {
      hoisted.getSessionMock.mockResolvedValueOnce(
        makeSession({ role: "super_admin", schoolId: null }),
      );
      const res = await requireAdmin({ permission: perm });
      expect(res).toEqual({
        ok: true,
        session: expect.objectContaining({ role: "super_admin" }),
        school: null,
        tenantDb: null,
      });
    }
    expect(hoisted.resolveTenantBySchoolIdMock).not.toHaveBeenCalled();
  });

  it("returns 403 when tenant schoolId is missing and propagates TenantResolutionError or unknown errors", async () => {
    hoisted.getSessionMock.mockResolvedValueOnce(
      makeSession({ schoolId: null }),
    );
    const missingScope = await requireAdmin({ permission: "cms.content.view" });
    expect(missingScope.ok).toBe(false);
    if (!missingScope.ok) {
      expect(missingScope.response.status).toBe(403);
    }

    hoisted.getSessionMock.mockResolvedValueOnce(makeSession());
    hoisted.resolveTenantBySchoolIdMock.mockRejectedValueOnce(
      new hoisted.TenantResolutionError(
        "Tenant database reference missing.",
        500,
      ),
    );
    const resolutionErr = await requireAdmin({
      permission: "cms.content.view",
    });
    expect(resolutionErr.ok).toBe(false);
    if (!resolutionErr.ok) {
      expect(resolutionErr.response.status).toBe(500);
      await expect(resolutionErr.response.json()).resolves.toEqual({
        error: "Tenant database reference missing.",
      });
    }

    hoisted.getSessionMock.mockResolvedValueOnce(makeSession());
    hoisted.resolveTenantBySchoolIdMock.mockRejectedValueOnce(
      new Error("DB connection crash"),
    );
    await expect(
      requireAdmin({ permission: "cms.content.view" }),
    ).rejects.toThrow("DB connection crash");
  });

  it("sanitizes enabledModules, keeps common modules active, and blocks disallowed optional modules", async () => {
    hoisted.getSessionMock.mockResolvedValueOnce(makeSession());
    hoisted.resolveTenantBySchoolIdMock.mockResolvedValueOnce(
      PRESCHOOL_RESOLVED,
    );
    const deniedModule = await requireAdmin({
      permission: "cms.content.write",
      module: "tcVerification",
    });
    expect(deniedModule.ok).toBe(false);
    if (!deniedModule.ok) {
      expect(deniedModule.response.status).toBe(403);
      await expect(deniedModule.response.json()).resolves.toEqual({
        error: "Module 'tcVerification' is disabled for this institution",
      });
    }

    hoisted.getSessionMock.mockResolvedValueOnce(makeSession());
    hoisted.resolveTenantBySchoolIdMock.mockResolvedValueOnce(
      PRESCHOOL_RESOLVED,
    );
    const allowedCommon = await requireAdmin({
      permission: "cms.content.write",
      module: "programs",
    });
    expect(allowedCommon.ok).toBe(true);
    if (allowedCommon.ok) {
      expect(allowedCommon.school?.enabledModules.programs).toBe(true);
      expect(allowedCommon.school?.enabledModules.tcVerification).toBe(false);
      expect("marquee" in (allowedCommon.school?.enabledModules ?? {})).toBe(
        false,
      );
      expect(allowedCommon.tenantDb).toBe(TENANT_DB_STUB);
    }
  });
});

describe("public and page guards", () => {
  beforeEach(() => {
    hoisted.getSessionMock.mockReset();
    hoisted.resolveTenantBySchoolIdMock.mockReset();
    hoisted.getSchoolWithTenantDbMock.mockReset();
    hoisted.resolvePublicTenantFromRequestMock.mockReset();
    hoisted.notFoundMock.mockClear();
    hoisted.redirectMock.mockClear();
  });

  it("requirePublicTenant returns 404 when tenant missing or module inactive", async () => {
    const req = new Request("https://school.in/api/public/tc");

    hoisted.resolvePublicTenantFromRequestMock.mockResolvedValueOnce(null);
    const missing = await requirePublicTenant(req);
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.response.status).toBe(404);

    hoisted.resolvePublicTenantFromRequestMock.mockResolvedValueOnce(
      PRESCHOOL_RESOLVED,
    );
    const disabled = await requirePublicTenant(req, {
      module: "tcVerification",
    });
    expect(disabled.ok).toBe(false);
    if (!disabled.ok) expect(disabled.response.status).toBe(404);

    hoisted.resolvePublicTenantFromRequestMock.mockResolvedValueOnce(
      PRESCHOOL_RESOLVED,
    );
    const ok = await requirePublicTenant(req, { module: "achievements" });
    expect(ok.ok).toBe(true);
  });

  it("requirePublicPage triggers notFound for missing tenant or disabled module", async () => {
    hoisted.getSchoolWithTenantDbMock.mockResolvedValueOnce(null);
    await expect(requirePublicPage("missing.in")).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );

    hoisted.getSchoolWithTenantDbMock.mockResolvedValueOnce(PRESCHOOL_RESOLVED);
    await expect(
      requirePublicPage("school.in", { module: "tcVerification" }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    hoisted.getSchoolWithTenantDbMock.mockResolvedValueOnce(PRESCHOOL_RESOLVED);
    await expect(
      requirePublicPage("school.in", { module: "programs" }),
    ).resolves.toBe(PRESCHOOL_RESOLVED);
  });

  it("requireAdminPage redirects safely without looping on TenantResolutionError", async () => {
    hoisted.getSessionMock.mockResolvedValueOnce(null);
    await expect(
      requireAdminPage({ permission: "cms.content.view" }),
    ).rejects.toThrow("NEXT_REDIRECT:/login");

    hoisted.getSessionMock.mockResolvedValueOnce(
      makeSession({ role: "super_admin", schoolId: null }),
    );
    await expect(
      requireAdminPage({ permission: "cms.content.view" }),
    ).rejects.toThrow("NEXT_REDIRECT:/super-admin");

    hoisted.getSessionMock.mockResolvedValueOnce(
      makeSession({ schoolId: null }),
    );
    await expect(
      requireAdminPage({ permission: "cms.content.view" }),
    ).rejects.toThrow("NEXT_REDIRECT:/login");

    hoisted.getSessionMock.mockResolvedValueOnce(
      makeSession({ role: "cms_manager" }),
    );
    await expect(
      requireAdminPage({
        permission: "crm.enquiries.view_all",
        redirectTo: "/admin/cms",
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/cms");

    hoisted.getSessionMock.mockResolvedValueOnce(makeSession());
    hoisted.resolveTenantBySchoolIdMock.mockRejectedValueOnce(
      new hoisted.TenantResolutionError("School suspended", 403),
    );
    await expect(
      requireAdminPage({ permission: "cms.content.view" }),
    ).rejects.toThrow("NEXT_REDIRECT:/login");

    hoisted.getSessionMock.mockResolvedValueOnce(makeSession());
    hoisted.resolveTenantBySchoolIdMock.mockResolvedValueOnce(
      PRESCHOOL_RESOLVED,
    );
    await expect(
      requireAdminPage({
        permission: "cms.content.write",
        module: "tcVerification",
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/admin");

    hoisted.getSessionMock.mockResolvedValueOnce(makeSession());
    hoisted.resolveTenantBySchoolIdMock.mockResolvedValueOnce(
      PRESCHOOL_RESOLVED,
    );
    const ok = await requireAdminPage({
      permission: "cms.content.write",
      module: "programs",
    });
    expect(ok.session.schoolId).toBe("school-1");
    expect(ok.enabledModules.programs).toBe(true);
    expect(ok.enabledModules.tcVerification).toBe(false);
  });

  it("requireSuperAdminPage allows only super_admin", async () => {
    hoisted.getSessionMock.mockResolvedValueOnce(null);
    await expect(requireSuperAdminPage()).rejects.toThrow(
      "NEXT_REDIRECT:/login",
    );

    hoisted.getSessionMock.mockResolvedValueOnce(
      makeSession({ role: "school_admin" }),
    );
    await expect(requireSuperAdminPage()).rejects.toThrow(
      "NEXT_REDIRECT:/admin",
    );

    const superSession = makeSession({ role: "super_admin", schoolId: null });
    hoisted.getSessionMock.mockResolvedValueOnce(superSession);
    await expect(requireSuperAdminPage()).resolves.toEqual(superSession);
  });
});
