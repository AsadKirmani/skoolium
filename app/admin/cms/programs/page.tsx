import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import { ProgramsManager } from "@/components/admin/programs-manager";

export default async function ProgramsPage() {
  const session = await getSession();

  if (!session || !session.schoolId || !session.schoolType) {
    redirect("/login");
  }

  if (
    !["school_admin", "cms-manager"].includes(session.role) ||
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

  const PAGE_COPY = {
    preschool: {
      title: "Preschool Programmes",
      subtitle:
        "Manage Playgroup, Nursery, LKG, and UKG programmes, age criteria, and fee summaries.",
    },
    k12: {
      title: "Classes, Eligibility & Fee Structure",
      subtitle:
        "Manage class-wise admission criteria, subjects, and fee summaries shown on your public website.",
    },
    college: {
      title: "Courses & Programmes",
      subtitle:
        "Manage UG, PG, Diploma, and Certificate courses with duration, eligibility, intake, and syllabus.",
    },
  }[session.schoolType];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          {PAGE_COPY.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{PAGE_COPY.subtitle}</p>
      </div>

      <ProgramsManager
        schoolType={session.schoolType}
        initialItems={items}
        canManage={session.role === "school_admin"}
      />
    </div>
  );
}
