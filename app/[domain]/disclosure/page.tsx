import { notFound } from "next/navigation";
import { FiExternalLink, FiFileText } from "react-icons/fi";
import { db } from "@/prisma/db";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { Suspense } from "react";

interface PageProps {
  params: Promise<{ domain: string }>;
}

interface DisclosureInfo {
  general?: {
    affiliationNo?: string;
    schoolCode?: string;
    principalName?: string;
    principalQualification?: string;
  };
  staff?: {
    principalCount?: number;
    totalTeachers?: number;
    pgt?: number;
    tgt?: number;
    prt?: number;
    teacherSectionRatio?: string;
    specialEducator?: string;
    counsellor?: string;
  };
  infrastructure?: {
    campusAreaSqMtr?: string | number;
    classroomsCount?: string | number;
    labsCount?: string | number;
    internetFacility?: boolean;
    girlsToilets?: number;
    boysToilets?: number;
    inspectionVideoUrl?: string;
  };
  academics?: {
    classXResults?: ResultRow[];
    classXIIResults?: ResultRow[];
  };
}

interface ResultRow {
  year: string | number;
  registered: string | number;
  passed: string | number;
  passPercentage: string | number;
}

async function DisclosureContent({
  params,
}: PageProps) {
  const { domain } = await params;
  const normalized = decodeURIComponent(domain).toLowerCase();

  const school = await db.orm.public.Schools
    .select(
      "id",
      "name",
      "address",
      "phone",
      "email",
      "enabledModules",
      "disclosureInfo"
    )
    .where((s) =>
      and(
        s.isActive.eq(true),
        or(s.slug.eq(normalized), s.customDomain.eq(normalized))
      )
    )
    .first();

  if (
    !school ||
    typeof school.enabledModules !== "object" ||
    school.enabledModules === null ||
    !("mandatoryDisclosure" in school.enabledModules) ||
    !school.enabledModules.mandatoryDisclosure
  ) {
    notFound();
  }

  const docs = await db.orm.public.DisclosureDocs
    .select("id", "code", "title", "fileUrl", "fileSizeLabel")
    .where({ schoolId: school.id })
    .orderBy([(d) => d.displayOrder.asc(), (d) => d.code.asc()])
    .all();



  const info = (school.disclosureInfo ?? {}) as DisclosureInfo;
  const general = info.general ?? {};
  const staff = info.staff ?? {};
  const infra = info.infrastructure ?? {};
  const classX = info.academics?.classXResults ?? [];
  const classXII = info.academics?.classXIIResults ?? [];

  const generalRows = [
    ["Name of the School", school.name],
    ["Affiliation No.", general.affiliationNo || "—"],
    ["School Code", general.schoolCode || "—"],
    ["Complete Address", school.address || "—"],
    ["Principal Name", general.principalName || "—"],
    ["Principal Qualification", general.principalQualification || "—"],
    ["School Email ID", school.email || "—"],
    ["Contact Details", school.phone || "—"],
  ];

  const staffRows = [
    ["Principal", staff.principalCount ?? "—"],
    ["Total No. of Teachers", staff.totalTeachers ?? "—"],
    ["PGT", staff.pgt ?? "—"],
    ["TGT", staff.tgt ?? "—"],
    ["PRT", staff.prt ?? "—"],
    ["Teachers Section Ratio", staff.teacherSectionRatio || "—"],
    ["Details of Special Educator", staff.specialEducator || "—"],
    ["Details of Counsellor & Wellness Teacher", staff.counsellor || "—"],
  ];

  const infraRows = [
    ["Total Campus Area (in sq mtr)", infra.campusAreaSqMtr || "—"],
    ["No. and Size of Classrooms", infra.classroomsCount || "—"],
    ["No. and Size of Laboratories (incl. Computer Lab)", infra.labsCount || "—"],
    ["Internet Facility", infra.internetFacility ? "Yes" : "No"],
    ["No. of Girls Toilets", infra.girlsToilets ?? "—"],
    ["No. of Boys Toilets", infra.boysToilets ?? "—"],
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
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

      {/* Section A: General Information */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          A. General Information
        </h2>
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
              {generalRows.map(([label, value], i) => (
                <tr key={label}>
                  <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-700">{label}</td>
                  <td className="px-4 py-3 text-slate-900">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section B: Documents & Information */}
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
                  <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                    No disclosure documents uploaded yet.
                  </td>
                </tr>
              ) : (
                docs.map((doc) => (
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
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "var(--primary, #112b4f)" }}
                        className="inline-flex items-center gap-1.5 font-semibold hover:underline"
                      >
                        <span>
                          View PDF{doc.fileSizeLabel ? ` (${doc.fileSizeLabel})` : ""}
                        </span>
                        <FiExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section C: Result & Academics (renders if data exists) */}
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
                      <td className="px-4 py-2.5 font-medium text-slate-900">{row.year}</td>
                      <td className="px-4 py-2.5 text-slate-700">{row.registered}</td>
                      <td className="px-4 py-2.5 text-slate-700">{row.passed}</td>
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
                      <td className="px-4 py-2.5 font-medium text-slate-900">{row.year}</td>
                      <td className="px-4 py-2.5 text-slate-700">{row.registered}</td>
                      <td className="px-4 py-2.5 text-slate-700">{row.passed}</td>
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

      {/* Section D: Staff (Teaching) */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          D. Staff (Teaching)
        </h2>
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
              {staffRows.map(([label, value], i) => (
                <tr key={label}>
                  <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-700">{label}</td>
                  <td className="px-4 py-3 text-slate-900">{String(value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section E: School Infrastructure */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          E. School Infrastructure
        </h2>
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
              {infraRows.map(([label, value], i) => (
                <tr key={label}>
                  <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-700">{label}</td>
                  <td className="px-4 py-3 text-slate-900">{String(value)}</td>
                </tr>
              ))}
              {infra.inspectionVideoUrl && (
                <tr>
                  <td className="px-4 py-3 text-slate-500">{infraRows.length + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    School Inspection Video (YouTube)
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={infra.inspectionVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "var(--primary, #112b4f)" }}
                      className="inline-flex items-center gap-1.5 font-semibold hover:underline"
                    >
                      <span>Watch Video</span>
                      <FiExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}


export default function DisclosurePage({ params }: PageProps) {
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