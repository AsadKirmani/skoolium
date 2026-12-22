import { controlDb } from "@/lib/prisma/resolver";
import { requireAdminPage } from "@/lib/guards";
import type { InstitutionContent } from "@/types/school";
import { PreschoolContentForm } from "@/components/admin/website/campus-life/preschool-content-form";
import { K12ContentForm } from "@/components/admin/website/campus-life/k12-content-form";
import { CollegeContentForm } from "@/components/admin/website/campus-life/college-content-form";

export default async function CampusLifePage() {
  const { session, schoolType } = await requireAdminPage({
    permission: "cms.content.view",
    module: "campusLife",
  });

  const school = await controlDb.orm.public.Schools.select("institutionContent")
    .where({ id: session.schoolId })
    .first();

  const content = (school?.institutionContent ?? {}) as InstitutionContent;

  if (schoolType === "preschool") {
    return <PreschoolContentForm initialContent={content} />;
  }

  if (schoolType === "college") {
    return <CollegeContentForm initialContent={content} />;
  }

  return <K12ContentForm initialContent={content} />;
}
