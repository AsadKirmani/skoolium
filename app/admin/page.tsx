import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { buildLiveSiteUrl } from "@/lib/url-helpers";
import {
  getCmsManagerDashboardData,
  getCrmManagerDashboardData,
  getSchoolAdminDashboardData,
  type DashboardSchoolContext,
} from "@/lib/admin/dashboard-data";
import { SchoolAdminDashboard } from "@/components/admin/dashboard/school-admin-dashboard";
import { CmsManagerDashboard } from "@/components/admin/dashboard/website-coordinator-dashboard";
import { CrmManagerDashboard } from "@/components/admin/dashboard/admissions-officer-dashboard";
import { DashboardSkeleton } from "@/components/admin/dashboard/dashboard-skeleton";
import { controlDb, getTenantDb } from "@/lib/prisma/resolver";

export const dynamic = "force-dynamic";

async function AdminOverviewContent() {
  const session = await getSession();
  if (!session) redirect("/login");

  if (session.role === "super_admin") {
    if (session.schoolId === null) {
      redirect("/super-admin");
    }
    redirect("/login");
  }

  if (!session.schoolId) {
    redirect("/login");
  }

  const school = await controlDb.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "customDomain",
    "schoolType",
    "isActive",
    "enabledModules",
    "logoUrl",
    "phone",
    "address",
    "institutionContent",
    "provisioningStatus",
    "dbConnectionRef",
    "tenantKey",
  )
    .where({ id: session.schoolId })
    .first();

  if (
    !school ||
    !school.isActive ||
    school.provisioningStatus !== "active" ||
    !school.dbConnectionRef
  ) {
    redirect("/login");
  }

  const schoolType = school.schoolType as SchoolType;
  const enabledModules = sanitizeEnabledModules(
    schoolType,
    (school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  const liveUrl = buildLiveSiteUrl({
    slug: school.slug,
    customDomain: school.customDomain,
  });
  const tenantDb = getTenantDb(school.tenantKey, school.dbConnectionRef);

  const ctx: DashboardSchoolContext = {
    id: school.id,
    tenantDb: tenantDb,
    name: school.name,
    schoolType,
    enabledModules,
    liveSiteUrl: liveUrl?.href ?? null,
    logoUrl: school.logoUrl,
    phone: school.phone,
    address: school.address,
    institutionContent: school.institutionContent,
  };

  if (session.role === "cms_manager") {
    const data = await getCmsManagerDashboardData(ctx);
    return <CmsManagerDashboard data={data} />;
  }

  if (session.role === "crm_manager") {
    const data = await getCrmManagerDashboardData(ctx);
    return <CrmManagerDashboard data={data} />;
  }

  if (session.role === "school_admin") {
    const data = await getSchoolAdminDashboardData(ctx);
    return <SchoolAdminDashboard data={data} />;
  }

  redirect("/login");
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AdminOverviewContent />
    </Suspense>
  );
}
