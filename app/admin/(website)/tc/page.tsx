import { redirect } from "next/navigation";
import { controlDb } from "@/lib/prisma/resolver";
import { getSession } from "@/lib/auth";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { TcManager } from "@/components/admin/website/tc/tc-manager";

export default async function AdminTcPage() {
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
    "provisioningStatus",
    "isActive",
  )
    .where({ id: session.schoolId })
    .first();

  if (!school || !school.isActive || school.provisioningStatus !== "active") {
    redirect("/admin");
  }

  const modules = sanitizeEnabledModules(
    school.schoolType as SchoolType,
    (school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  if (!modules.tcVerification) {
    redirect("/admin");
  }

  return <TcManager />;
}