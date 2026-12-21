import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules, MandatoryDisclosureInfo } from "@/types/school";
import { DisclosureWorkspace } from "@/components/admin/website/disclosure/disclosure-workspace";
import { controlDb, getTenantDb } from "@/lib/prisma/resolver";

export default async function DisclosurePage() {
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
    "disclosureInfo",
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

  if (!modules.mandatoryDisclosure) {
    redirect("/admin");
  }
  const tenantDb = getTenantDb(school.tenantKey, school.dbConnectionRef);

  const docs = await tenantDb.orm.public.DisclosureDocs.select(
    "id",
    "code",
    "title",
    "fileUrl",
    "fileSizeLabel",
    "displayOrder",
  )
    .orderBy([(d) => d.displayOrder.asc(), (d) => d.code.asc()])
    .all();

  return (
    <DisclosureWorkspace
      initialInfo={(school.disclosureInfo ?? {}) as MandatoryDisclosureInfo}
      initialDocs={docs}
    />
  );
}
