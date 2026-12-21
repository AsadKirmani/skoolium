import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import type { InstitutionContent } from "@/types/school";
import { PreschoolContentForm } from "@/components/admin/website/campus-life/preschool-content-form";
import { K12ContentForm } from "@/components/admin/website/campus-life/k12-content-form";
import { CollegeContentForm } from "@/components/admin/website/campus-life/college-content-form";
import { controlDb } from "@/lib/prisma/resolver";

export default async function CampusLifePage() {
  const session = await getSession();

  if (!session || !session.schoolId || !session.schoolType) {
    redirect("/login");
  }

  if (
    !["school_admin", "cms_manager"].includes(session.role) ||
    !isModuleAllowedForType(session.schoolType, "campusLife")
  ) {
    redirect("/admin");
  }

  const school = await controlDb.orm.public.Schools.select("institutionContent")
    .where({ id: session.schoolId })
    .first();

  const content = (school?.institutionContent ?? {}) as InstitutionContent;

  if (session.schoolType === "preschool") {
    return <PreschoolContentForm initialContent={content} />;
  }

  if (session.schoolType === "college") {
    return <CollegeContentForm initialContent={content} />;
  }

  return <K12ContentForm initialContent={content} />;
}