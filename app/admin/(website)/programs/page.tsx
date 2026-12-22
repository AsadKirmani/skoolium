import { requireAdminPage } from "@/lib/guards";
import { ProgramsManager } from "@/components/admin/website/programs/programs-manager";

export default async function ProgramsPage() {
  const { schoolType, tenantDb } = await requireAdminPage({
    permission: "cms.content.view",
    module: "programs",
  });

  const items = await tenantDb.orm.public.Programs.select(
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
    .orderBy([(p) => p.displayOrder.asc(), (p) => p.createdAt.desc()])
    .all();

  return <ProgramsManager schoolType={schoolType} initialItems={items} />;
}
