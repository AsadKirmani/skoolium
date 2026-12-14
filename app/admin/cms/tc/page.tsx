import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { TcManager } from "@/components/admin/tc/tc-manager";

export default async function AdminTcPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "cms_manager"].includes(session.role)) {
    redirect("/admin");
  }

  const school = await db.orm.public.Schools.select(
    "schoolType",
    "enabledModules",
  )
    .where({ id: session.schoolId })
    .first();

  if (!school) {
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