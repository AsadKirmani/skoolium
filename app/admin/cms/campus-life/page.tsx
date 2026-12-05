import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import type { InstitutionContent } from "@/types/school";
import { CampusLifeManager } from "@/components/admin/campus-life-manager";
import { PreschoolContentForm } from "@/components/admin/preschool-content-form";
import { CollegeContentForm } from "@/components/admin/college-content-form";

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

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: session.schoolId })
    .first();

  const content = (school?.institutionContent ?? {}) as InstitutionContent;
  const canEdit = session.role === "school_admin";

  const PAGE_COPY = {
    preschool: {
      title: "Daycare, Safety & Age Criteria",
      subtitle:
        "Manage play-based curriculum, daycare timings, CCTV policy, age calculator rules, and parent testimonials.",
    },
    k12: {
      title: "Campus, Academics & Transport",
      subtitle:
        "Manage board affiliation, academic calendar, transport routes, facilities, and clubs.",
    },
    college: {
      title: "Placements, NAAC & Statutory Info",
      subtitle:
        "Manage university affiliation, placements, recruiters, scholarships, committees, and NAAC/NIRF disclosures.",
    },
  }[session.schoolType];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Campus, Academics &amp; Transport
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage board affiliation, academic calendar, transport routes,
          facilities, and clubs.
        </p>
      </div>

      {session.schoolType === "preschool" ? (
        <PreschoolContentForm initialContent={content} canEdit={canEdit} />
      ) : session.schoolType === "college" ? (
        <CollegeContentForm initialContent={content} canEdit={canEdit} />
      ) : (
        <CampusLifeManager initialContent={content} canEdit={canEdit} />
      )}
    </div>
  );
}
