import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FiExternalLink, FiFileText } from "react-icons/fi";
import { db } from "@/prisma/db";
import { safeAssetUrlSchema } from "@/lib/api-helpers";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import { getSchoolByDomain } from "@/lib/tenant";
import type { EnabledModules, MandatoryDisclosureInfo } from "@/types/school";
import { requirePublicPage } from "@/lib/guards";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ domain: string }>;
}

interface ResultRow {
  year: string | number;
  registered: string | number;
  passed: string | number;
  passPercentage: string | number;
}

function getSafeHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const parsed = safeAssetUrlSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

function InfoTable({
  rows,
}: {
  rows: ReadonlyArray<readonly [string, string | number]>;
}) {
  return (
    <div
      style={{ borderRadius: "var(--radius, 0.5rem)" }}
      className="overflow-x-auto border border-slate-200 bg-white"
    >
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="w-16 px-4 py-3">S.No.</th>
            <th className="px-4 py-3">Information</th>
            <th className="px-4 py-3">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(([label, value], i) => (
            <tr key={label}>
              <td className="px-4 py-3 text-slate-500">{i + 1}</td>
              <td className="px-4 py-3 font-medium text-slate-700">{label}</td>
              <td className="px-4 py-3 text-slate-900">{String(value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function DisclosurePage({ params }: PageProps) {
  const { domain } = await params;
  const school = await requirePublicPage(domain, {
    module: "mandatoryDisclosure",
  });

  if (!school) {
    notFound();
  }

  const enabledModules = sanitizeEnabledModules(
    school.schoolType,
    (school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  if (!enabledModules.mandatoryDisclosure) {
    notFound();
  }

  const docs = await db.orm.public.DisclosureDocs.select(
    "id",
    "code",
    "title",
    "fileUrl",
    "fileSizeLabel",
  )
    .where({ schoolId: school.id })
    .orderBy([(d) => d.displayOrder.asc(), (d) => d.code.asc()])
    .all();

  const info = (school.disclosureInfo ?? {}) as MandatoryDisclosureInfo;
  const general = info.general ?? {};
  const staff = info.staff ?? {};
  const infra = info.infrastructure ?? {};
  const academics = info.academics as
    { classXResults?: ResultRow[]; classXIIResults?: ResultRow[] } | undefined;
  const classX = academics?.classXResults ?? [];
  const classXII = academics?.classXIIResults ?? [];
  const safeVideoUrl = getSafeHref(infra.inspectionVideoUrl);

  const generalRows = [
    ["Name of the School", school.name],
    ["Affiliation No.", general.affiliationNo || "—"],
    ["School Code", general.schoolCode || "—"],
    ["Complete Address", school.address || "—"],
    ["Principal Name", general.principalName || "—"],
    ["Principal Qualification", general.principalQualification || "—"],
    ["School Email ID", school.email || "—"],
    ["Contact Details", school.phone || "—"],
  ] as const;

  const staffRows = [
    ["Principal", staff.principalCount ?? "—"],
    ["Total No. of Teachers", staff.totalTeachers ?? "—"],
    ["PGT", staff.pgt ?? "—"],
    ["TGT", staff.tgt ?? "—"],
    ["PRT", staff.prt ?? "—"],
    ["Teachers Section Ratio", staff.teacherSectionRatio || "—"],
    ["Details of Special Educator", staff.specialEducator || "—"],
    ["Details of Counsellor & Wellness Teacher", staff.counsellor || "—"],
  ] as const;

  const infraRows = [
    ["Total Campus Area (in sq mtr)", infra.campusAreaSqMtr || "—"],
    ["No. and Size of Classrooms", infra.classroomsCount || "—"],
    [
      "No. and Size of Laboratories (incl. Computer Lab)",
      infra.labsCount || "—",
    ],
    ["Internet Facility", infra.internetFacility ? "Yes" : "No"],
    ["No. of Girls Toilets", infra.girlsToilets ?? "—"],
    ["No. of Boys Toilets", infra.boysToilets ?? "—"],
  ] as const;

  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-2 border-b border-slate-200 pb-6">
        <p
          style={{ color: "var(--primary, #112b4f)" }}
          className="text-xs font-bold uppercase tracking-wider"
        >
          Appendix – IX
        </p>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Mandatory Public Disclosure
        </h1>
        <p className="text-sm text-slate-600">{school.name}</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          A. General Information
        </h2>
        <InfoTable rows={generalRows} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          B. Documents &amp; Information
        </h2>
        <div
          style={{ borderRadius: "var(--radius, 0.5rem)" }}
          className="overflow-x-auto border border-slate-200 bg-white"
        >
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="w-24 px-4 py-3">Code</th>
                <th className="px-4 py-3">Document / Information</th>
                <th className="px-4 py-3 text-right">Document Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {docs.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No disclosure documents uploaded yet.
                  </td>
                </tr>
              ) : (
                docs.map((doc) => {
                  const safeDocUrl = getSafeHref(doc.fileUrl);
                  return (
                    <tr key={doc.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {doc.code}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <span className="inline-flex items-center gap-2">
                          <FiFileText className="h-4 w-4 shrink-0 text-slate-400" />
                          <span>{doc.title}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {safeDocUrl ? (
                          <a
                            href={safeDocUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "var(--primary, #112b4f)" }}
                            className="inline-flex items-center gap-1.5 font-semibold hover:underline"
                          >
                            <span>
                              View PDF
                              {doc.fileSizeLabel
                                ? ` (${doc.fileSizeLabel})`
                                : ""}
                            </span>
                            <FiExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Unavailable
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {(classX.length > 0 || classXII.length > 0) && (
        <section className="space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            C. Result &amp; Academics
          </h2>
          {classX.length > 0 && (
            <div
              style={{ borderRadius: "var(--radius, 0.5rem)" }}
              className="overflow-x-auto border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold uppercase text-slate-600">
                Result Class: X
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Year</th>
                    <th className="px-4 py-2.5">Registered</th>
                    <th className="px-4 py-2.5">Passed</th>
                    <th className="px-4 py-2.5">Pass %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classX.map((row) => (
                    <tr key={row.year}>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {row.year}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {row.registered}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {row.passed}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-emerald-700">
                        {row.passPercentage}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {classXII.length > 0 && (
            <div
              style={{ borderRadius: "var(--radius, 0.5rem)" }}
              className="overflow-x-auto border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold uppercase text-slate-600">
                Result Class: XII
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Year</th>
                    <th className="px-4 py-2.5">Registered</th>
                    <th className="px-4 py-2.5">Passed</th>
                    <th className="px-4 py-2.5">Pass %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classXII.map((row) => (
                    <tr key={row.year}>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {row.year}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {row.registered}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {row.passed}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-emerald-700">
                        {row.passPercentage}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          D. Staff (Teaching)
        </h2>
        <InfoTable rows={staffRows} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          E. School Infrastructure
        </h2>
        <InfoTable rows={infraRows} />
        {safeVideoUrl && (
          <div className="pt-1">
            <a
              href={safeVideoUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "var(--primary, #112b4f)" }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
            >
              <span>Watch School Inspection Video</span>
              <FiExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}
      </section>
    </main>
  );
}
