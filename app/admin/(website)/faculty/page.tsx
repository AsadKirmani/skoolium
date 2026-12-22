import { requireAdminPage } from "@/lib/guards";
import { FacultyManager } from "@/components/admin/website/faculty/faculty-manager";

export default async function FacultyPage() {
  const { tenantDb } = await requireAdminPage({
    permission: "cms.content.view",
    module: "faculty",
  });

  const items = await tenantDb.orm.public.Faculty.select(
    "id",
    "name",
    "designation",
    "department",
    "qualification",
    "experience",
    "photoUrl",
    "bio",
    "displayOrder",
    "isPublished",
  )
    .orderBy([(f) => f.displayOrder.asc(), (f) => f.createdAt.desc()])
    .all();

  return <FacultyManager initialItems={items} />;
}