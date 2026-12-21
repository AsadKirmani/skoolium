import { redirect } from "next/navigation";
import { controlDb, getTenantDb } from "@/lib/prisma/resolver";
import { getSession } from "@/lib/auth";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { ProgramsManager } from "@/components/admin/website/programs/programs-manager";

export default async function ProgramsPage() {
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

  const schoolType = school.schoolType as SchoolType;
  const modules = sanitizeEnabledModules(
    schoolType,
    (school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  if (!modules.programs) {
    redirect("/admin");
  }

  const tenantDb = getTenantDb(school.tenantKey, school.dbConnectionRef);

  const items = await tenantDb.orm.public.Programs.select(
    "id",
    "category",
    "title",
    "eligibility",
    "durationOrAge",
    "feeSummary",
    "intake",
    "description",
    "syllabusUrl",
    "displayOrder",
    "isPublished",
  )
    .orderBy([(p) => p.displayOrder.asc(), (p) => p.createdAt.desc()])
    .all();

  return (
    <ProgramsManager
      schoolType={schoolType}
      initialItems={items}
      canManage={session.role === "school_admin"}
    />
  );
}