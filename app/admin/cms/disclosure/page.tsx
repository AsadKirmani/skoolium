import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { DisclosureInfoForm } from "@/components/admin/disclosure-info-form";
import { DisclosureManager } from "@/components/admin/disclosure-manager";
import type { MandatoryDisclosureInfo } from "@/types/school";

export default async function DisclosurePage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "clerk"].includes(session.role)) {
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

  const isAdmin = session.role === "school_admin";

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Mandatory Disclosure
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage statutory school details, staff counts, infrastructure, and
          official PDF documents.
        </p>
      </div>

      {/* Section B: Statutory PDF Documents */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            B. Documents &amp; Information (PDFs)
          </h2>
          <p className="text-xs text-slate-500">
            Affiliation certificates, NOCs, fee structure, and academic
            calendar.
          </p>
        </div>
        <DisclosureManager initialDocs={docs} canDelete={isAdmin} />
      </section>

      <hr className="border-slate-200" />

      {/* Sections A, D, E: Structured School Details */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            A, D &amp; E. General, Staff &amp; Infrastructure Details
          </h2>
          <p className="text-xs text-slate-500">
            {isAdmin
              ? "Update statutory details displayed on your public Mandatory Disclosure page."
              : "View-only for clerks. Only a school admin can save changes here."}
          </p>
        </div>
        <DisclosureInfoForm
          initialInfo={
            (school?.disclosureInfo ?? {}) as MandatoryDisclosureInfo
          }
        />
      </section>
    </div>
  );
}
