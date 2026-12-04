import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { disclosureDocs, schools } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { DisclosureInfoForm } from "@/components/admin/DisclosureInfoForm";
import { DisclosureManager } from "@/components/admin/disclosure-manager";

export default async function DisclosurePage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "clerk"].includes(session.role)) {
    redirect("/admin");
  }

  const [[school], docs] = await Promise.all([
    db
      .select({
        disclosureInfo: schools.disclosureInfo,
      })
      .from(schools)
      .where(eq(schools.id, session.schoolId))
      .limit(1),
    db
      .select({
        id: disclosureDocs.id,
        code: disclosureDocs.code,
        title: disclosureDocs.title,
        fileUrl: disclosureDocs.fileUrl,
        fileSizeLabel: disclosureDocs.fileSizeLabel,
        displayOrder: disclosureDocs.displayOrder,
      })
      .from(disclosureDocs)
      .where(eq(disclosureDocs.schoolId, session.schoolId))
      .orderBy(asc(disclosureDocs.displayOrder), asc(disclosureDocs.code)),
  ]);

  const isAdmin = session.role === "school_admin";

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Mandatory Disclosure
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage statutory school details, staff counts, infrastructure, and official PDF documents.
        </p>
      </div>

      {/* Section B: Statutory PDF Documents */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            B. Documents &amp; Information (PDFs)
          </h2>
          <p className="text-xs text-slate-500">
            Affiliation certificates, NOCs, fee structure, and academic calendar.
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
        <DisclosureInfoForm initialInfo={school?.disclosureInfo ?? {}} />
      </section>
    </div>
  );
}