import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import { ProgramsManager } from "@/components/admin/programs/programs-manager";

export default async function ProgramsPage() {
  const session = await getSession();

  if (!session || !session.schoolId || !session.schoolType) {
    redirect("/login");
  }

  if (
    !["school_admin", "cms_manager"].includes(session.role) ||
    !isModuleAllowedForType(session.schoolType, "programs")
  ) {
    redirect("/admin");
  }

  const items = await db.orm.public.Programs.select(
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
    .where({ schoolId: session.schoolId })
    .orderBy([(p) => p.displayOrder.asc(), (p) => p.createdAt.desc()])
    .all();

  return (
    <ProgramsManager
      schoolType={session.schoolType}
      initialItems={items}
      canManage={session.role === "school_admin"}
    />
  );
}