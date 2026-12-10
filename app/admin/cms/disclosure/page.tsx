import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import type { MandatoryDisclosureInfo } from "@/types/school";
import { DisclosureWorkspace } from "@/components/admin/disclosure/disclosure-workspace";

export default async function DisclosurePage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "cms_manager"].includes(session.role)) {
    redirect("/admin");
  }

  const [school, docs] = await Promise.all([
    db.orm.public.Schools.select("disclosureInfo")
      .where({ id: session.schoolId })
      .first(),
    db.orm.public.DisclosureDocs.select(
      "id",
      "code",
      "title",
      "fileUrl",
      "fileSizeLabel",
      "displayOrder",
    )
      .where({ schoolId: session.schoolId })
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