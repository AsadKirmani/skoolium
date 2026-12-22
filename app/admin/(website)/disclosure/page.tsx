import { controlDb } from "@/lib/prisma/resolver";
import { requireAdminPage } from "@/lib/guards";
import type { MandatoryDisclosureInfo } from "@/types/school";
import { DisclosureWorkspace } from "@/components/admin/website/disclosure/disclosure-workspace";

export default async function DisclosurePage() {
  const { session, tenantDb } = await requireAdminPage({
    permission: "cms.content.view",
    module: "mandatoryDisclosure",
  });

  const [school, docs] = await Promise.all([
    controlDb.orm.public.Schools.select("disclosureInfo")
      .where({ id: session.schoolId })
      .first(),
    tenantDb.orm.public.DisclosureDocs.select(
      "id",
      "code",
      "title",
      "fileUrl",
      "fileSizeLabel",
      "displayOrder",
    )
      .orderBy([(d) => d.displayOrder.asc(), (d) => d.code.asc()])
      .all(),
  ]);

  return (
    <DisclosureWorkspace
      initialInfo={(school?.disclosureInfo ?? {}) as MandatoryDisclosureInfo}
      initialDocs={docs}
    />
  );
}