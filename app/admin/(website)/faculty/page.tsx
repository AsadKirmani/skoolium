import { redirect } from "next/navigation";
import { controlDb, getTenantDb } from "@/lib/prisma/resolver";
import { getSession } from "@/lib/auth";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { FacultyManager } from "@/components/admin/website/faculty/faculty-manager";

export default async function FacultyPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "cms_manager"].includes(session.role)) {
    redirect("/admin");
  }

  const school = await controlDb.orm.public.Schools.select(
    "schoolType",
    "enabledModules",
    "tenantKey",
    "dbConnectionRef",
    "provisioningStatus",
    "isActive",
  )
    .where({ id: session.schoolId })
    .first();

  if (
    !school ||
    !school.isActive ||
    school.provisioningStatus !== "active" ||
    !school.dbConnectionRef
  ) {
    redirect("/admin");
  }

  const modules = sanitizeEnabledModules(
    school.schoolType as SchoolType,
    (school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  if (!modules.faculty) {
    redirect("/admin");
  }

  const tenantDb = getTenantDb(school.tenantKey, school.dbConnectionRef);

  const items = await tenantDb.orm.public.Faculty.select(
    "id",
    "name",
    "designation",
    "department",
    "qualification",
    "experience",
    "photoUrl",
    "bio",
    "displayOrder",
    "isPublished",
  )
    .orderBy([(f) => f.displayOrder.asc(), (f) => f.createdAt.desc()])
    .all();

  return (
    <FacultyManager
      initialItems={items}
      canManage={session.role === "school_admin"}
    />
  );
}