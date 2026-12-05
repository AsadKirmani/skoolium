import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import type { InstitutionContent } from "@/types/school";
import { CampusLifeManager } from "@/components/admin/campus-life-manager";

export default async function CampusLifePage() {
  const session = await getSession();

  if (!session || !session.schoolId || !session.schoolType) {
    redirect("/login");
  }

  if (
    !["school_admin", "clerk"].includes(session.role) ||
    !isModuleAllowedForType(session.schoolType, "campusLife")
  ) {
    redirect("/admin");
  }

  const school = await db.orm.public.Schools
    .select("institutionContent")
    .where({ id: session.schoolId })
    .first();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Campus, Academics &amp; Transport
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage board affiliation, academic calendar, transport routes, facilities, and clubs.
        </p>
      </div>

      <CampusLifeManager
        initialContent={(school?.institutionContent ?? {}) as InstitutionContent}
        canEdit={session.role === "school_admin"}
      />
    </div>
  );
}