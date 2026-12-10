import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import { FacultyManager } from "@/components/admin/faculty-manager";

export default async function FacultyPage() {
  const session = await getSession();

  if (!session || !session.schoolId || !session.schoolType) {
    redirect("/login");
  }

  if (
    !["school_admin", "cms_manager"].includes(session.role) ||
    !isModuleAllowedForType(session.schoolType, "faculty")
  ) {
    redirect("/admin");
  }

  const items = await db.orm.public.Faculty
    .select(
      "id",
      "name",
      "designation",
      "department",
      "qualification",
      "experience",
      "photoUrl",
      "bio",
      "displayOrder",
      "isPublished"
    )
    .where({ schoolId: session.schoolId })
    .orderBy([(f) => f.displayOrder.asc(), (f) => f.createdAt.desc()])
    .all();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Faculty Directory
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage teachers, departments, and qualifications displayed on your school website.
        </p>
      </div>

      <FacultyManager
        initialItems={items}
        canManage={session.role === "school_admin"}
      />
    </div>
  );
}