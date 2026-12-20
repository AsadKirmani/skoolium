"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  DomainSyncResult,
  OnboardSchoolInput,
  ProvisioningStatus,
  SchoolRow,
} from "./types";
import type { VercelDomainStatus } from "@/lib/vercel-domains";
import { normalizeDomainHost } from "@/lib/url-helpers";

export function useSchools() {
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshSchools = useCallback(async () => {
    try {
      const res = await fetch("/api/super-admin/schools", {
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Failed to load schools");
        return;
      }
      setSchools(data?.schools ?? []);
      setError(null);
    } catch {
      setError("Network error while loading schools");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/super-admin/schools", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load schools");
        }
        return data;
      })
      .then((data) => {
        setSchools(data?.schools ?? []);
        setError(null);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Failed to load schools",
        );
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const onboardSchool = useCallback(
    async (
      input: OnboardSchoolInput,
    ): Promise<{
      ok: boolean;
      error?: string;
      domainSync?: DomainSyncResult | null;
      provisioningWarning?: string | null;
    }> => {
      const payload: OnboardSchoolInput = {
        name: input.name.trim(),
        slug: input.slug.trim().toLowerCase(),
        customDomain: normalizeDomainHost(input.customDomain),
        schoolType: input.schoolType,
        adminName: input.adminName.trim(),
        adminEmail: input.adminEmail.trim().toLowerCase(),
        adminPassword: input.adminPassword,
        tenantDatabaseUrl: input.tenantDatabaseUrl
      };

      try {
        const res = await fetch("/api/super-admin/schools", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        });

        const data = await res.json().catch(() => null);
        if (!res.ok) {
          return {
            ok: false,
            error: data?.error || "Failed to onboard school",
          };
        }

        await refreshSchools();
        return {
          ok: true,
          domainSync: (data?.domainSync as DomainSyncResult | null) ?? null,
          provisioningWarning: (data?.provisioningWarning as string | undefined) ?? null
        };
      } catch {
        return {
          ok: false,
          error: "Network error while creating school. Please try again.",
        };
      }
    },
    [refreshSchools],
  );

  const updateSchoolDatabase = useCallback(
  async (
    schoolId: string,
    input: {
      tenantDatabaseUrl?: string;
      provisioningStatus?: ProvisioningStatus;
    },
  ): Promise<{ ok: boolean; error?: string; school?: SchoolRow }> => {
    try {
      const res = await fetch("/api/super-admin/schools", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          id: schoolId,
          ...(input.tenantDatabaseUrl?.trim()
            ? { tenantDatabaseUrl: input.tenantDatabaseUrl.trim() }
            : {}),
          ...(input.provisioningStatus
            ? { provisioningStatus: input.provisioningStatus }
            : {}),
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return {
          ok: false,
          error: data?.error || "Failed to update tenant database",
        };
      }

      const updatedSchool = data?.school as SchoolRow | undefined;
      if (updatedSchool) {
        setSchools((prev) =>
          prev.map((s) => (s.id === schoolId ? { ...s, ...updatedSchool } : s)),
        );
      }

      return { ok: true, school: updatedSchool };
    } catch {
      return { ok: false, error: "Network error while updating tenant DB" };
    }
  },
  [],
);

  const toggleSchoolActive = useCallback(
    async (school: SchoolRow) => {
      if (togglingId) return;

      const nextState = !school.isActive;
      setTogglingId(school.id);
      setError(null);

      try {
        const res = await fetch("/api/super-admin/schools", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ id: school.id, isActive: nextState }),
        });

        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setError(data?.error || "Failed to update school status");
          return;
        }

        setSchools((prev) =>
          prev.map((s) =>
            s.id === school.id ? { ...s, isActive: nextState } : s,
          ),
        );
      } catch {
        setError("Network error while updating school status");
      } finally {
        setTogglingId(null);
      }
    },
    [togglingId],
  );

  const updateSchoolDomain = useCallback(
    async (
      schoolId: string,
      customDomain: string | null,
    ): Promise<{
      ok: boolean;
      error?: string;
      school?: SchoolRow;
      domainStatus?: VercelDomainStatus | null;
    }> => {
      try {
        const res = await fetch("/api/super-admin/schools", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ id: schoolId, customDomain }),
        });

        const data = await res.json().catch(() => null);
        if (!res.ok) {
          return {
            ok: false,
            error: data?.error || "Failed to update custom domain",
          };
        }

        const updatedSchool = data?.school as SchoolRow | undefined;
        if (updatedSchool) {
          setSchools((prev) =>
            prev.map((s) =>
              s.id === schoolId ? { ...s, ...updatedSchool } : s,
            ),
          );
        }

        return {
          ok: true,
          school: updatedSchool,
          domainStatus:
            (data?.domainStatus as VercelDomainStatus | null) ?? null,
        };
      } catch {
        return {
          ok: false,
          error: "Network error while updating custom domain",
        };
      }
    },
    [],
  );

  const verifySchoolDomain = useCallback(
    async (
      schoolId: string,
    ): Promise<{
      ok: boolean;
      error?: string;
      domainStatus?: VercelDomainStatus | null;
    }> => {
      try {
        const res = await fetch("/api/super-admin/schools", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ id: schoolId, verifyDomain: true }),
        });

        const data = await res.json().catch(() => null);
        if (!res.ok) {
          return {
            ok: false,
            error: data?.error || "Failed to verify domain DNS",
          };
        }

        return {
          ok: true,
          domainStatus:
            (data?.domainStatus as VercelDomainStatus | null) ?? null,
        };
      } catch {
        return {
          ok: false,
          error: "Network error while verifying DNS",
        };
      }
    },
    [],
  );

  return {
    schools,
    loading,
    error,
    clearError: () => setError(null),
    togglingId,
    onboardSchool,
    toggleSchoolActive,
    updateSchoolDomain,
    verifySchoolDomain,
    updateSchoolDatabase
  };
}