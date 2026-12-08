import type { UserRole } from "@/lib/auth";
import { requireAdmin, type OptionalModuleKey } from "@/lib/guards";

export type { OptionalModuleKey };

/**
 * @deprecated Prefer `requireAdmin({ roles, module })` from `@/lib/guards`.
 * Delegates to `requireAdmin` so all routes share one auth and module-gating source of truth.
 */
export async function requireSchoolModuleAuth(
  allowedRoles: UserRole[],
  moduleKey: OptionalModuleKey,
) {
  const auth = await requireAdmin({
    roles: allowedRoles,
    module: moduleKey,
  });

  if (!auth.ok) {
    const body = (await auth.response
      .clone()
      .json()
      .catch(() => ({ error: "Forbidden" }))) as { error?: string };

    return {
      session: null,
      error: body.error || "Forbidden",
      status: auth.response.status as 401 | 403,
    };
  }

  return {
    error: null,
    status: 200 as const,
    session: auth.session,
  };
}
