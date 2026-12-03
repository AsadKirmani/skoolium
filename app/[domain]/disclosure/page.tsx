import { Suspense } from "react";
import { eq, asc } from "drizzle-orm";
import { FiFileText, FiExternalLink } from "react-icons/fi";
import { db } from "@/db";
import { disclosureDocs } from "@/db/schema";
import { requireTenantPage } from "@/lib/tenant";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function DisclosureContent({ params }: PageProps) {
  const { domain } = await params;
  const school = await requireTenantPage(domain, "mandatoryDisclosure");

  const docs = await db
    .select()
    .from(disclosureDocs)
    .where(eq(disclosureDocs.schoolId, school.id))
    .orderBy(asc(disclosureDocs.displayOrder), asc(disclosureDocs.code));

  return (
    <section className="py-14 max-w-4xl mx-auto px-4 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
          Regulatory Transparency
        </span>
        <h1
          style={{ fontFamily: `var(--font-heading), serif`, color: "var(--primary)" }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          Mandatory Public Disclosure
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Official board and statutory documents published by{" "}
          <strong className="text-slate-900">{school.name}</strong>.
        </p>
      </div>

      {docs.length === 0 ? (
        <div
          style={{ borderRadius: "var(--radius)" }}
          className="bg-white border border-slate-200 p-8 text-center text-sm text-slate-500"
        >
          No mandatory disclosure documents have been published yet.
        </div>
      ) : (
        <div
          style={{ borderRadius: "var(--radius)" }}
          className="bg-white border border-slate-200 divide-y divide-slate-200 overflow-hidden shadow-2xs"
        >
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <span
                  style={{
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-foreground)",
                    borderRadius: "var(--radius)",
                  }}
                  className="w-8 h-8 text-xs font-bold flex items-center justify-center shrink-0"
                >
                  {doc.code}
                </span>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {doc.title}
                  </p>
                  {doc.fileSizeLabel && (
                    <p className="text-xs text-slate-500 mt-0.5">{doc.fileSizeLabel}</p>
                  )}
                </div>
              </div>

              <a
                href={doc.fileUrl}
                target="_blank"
                rel="noreferrer"
                style={{ borderRadius: "var(--radius)" }}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-800 hover:bg-slate-100 transition shrink-0 w-fit"
              >
                <FiFileText className="text-slate-600" />
                <span>View PDF</span>
                <FiExternalLink className="text-slate-400" />
              </a>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function MandatoryDisclosurePage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          Loading disclosure documents...
        </div>
      }
    >
      <DisclosureContent params={params} />
    </Suspense>
  );
}