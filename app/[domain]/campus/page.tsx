import { Suspense } from "react";
import { FiExternalLink, FiFileText, FiShield } from "react-icons/fi";
import { requireTenantPage } from "@/lib/tenant";
import { AgeCalculator } from "@/components/public/age-calculator";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function CampusContent({ params }: PageProps) {
  const { domain } = await params;
  const { school } = await requireTenantPage(domain, "campusLife");

  if (school.schoolType === "preschool") {
    const pre = school.institutionContent?.preschool ?? {};
    const testimonials = pre.parentTestimonials ?? [];

    return (
      <section className="py-14 max-w-6xl mx-auto px-4 space-y-10">
        <div>
          <span
            style={{ color: "var(--accent)" }}
            className="text-xs font-bold uppercase tracking-[0.2em]"
          >
            Care, Safety &amp; Early Learning
          </span>
          <h1
            style={{
              fontFamily: `var(--font-heading), serif`,
              color: "var(--primary)",
            }}
            className="text-3xl sm:text-4xl font-bold mt-1"
          >
            Daycare, Safety &amp; Curriculum
          </h1>
          <div className="flex flex-wrap gap-3 mt-3 text-xs font-semibold text-slate-700">
            {pre.teacherChildRatio && (
              <span className="px-3 py-1 rounded-full bg-slate-100">
                Teacher–Child Ratio: {pre.teacherChildRatio}
              </span>
            )}
            {pre.daycareTimings && (
              <span className="px-3 py-1 rounded-full bg-slate-100">
                Daycare: {pre.daycareTimings}
              </span>
            )}
          </div>
        </div>

        {/* Interactive Age Calculator */}
        <AgeCalculator rules={pre.ageCriteria ?? []} />

        {/* Curriculum & Daycare */}
        <div className="grid gap-5 md:grid-cols-2">
          {pre.curriculumApproach && (
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="bg-white border border-slate-200 p-6 space-y-2"
            >
              <h2 className="text-base font-bold text-slate-900">
                Play-Based / Montessori Curriculum
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {pre.curriculumApproach}
              </p>
            </div>
          )}

          {pre.daycareDetails && (
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="bg-white border border-slate-200 p-6 space-y-2"
            >
              <h2 className="text-base font-bold text-slate-900">
                Daycare &amp; Extended Care
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {pre.daycareDetails}
              </p>
            </div>
          )}

          {pre.safetyAndCctvPolicy && (
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="bg-white border border-slate-200 p-6 space-y-2"
            >
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
                <FiShield
                  style={{ color: "var(--primary)" }}
                  className="w-4 h-4"
                />
                <span>Safety, Hygiene &amp; CCTV Policy</span>
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {pre.safetyAndCctvPolicy}
              </p>
            </div>
          )}

          {pre.transportInfo && (
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="bg-white border border-slate-200 p-6 space-y-2"
            >
              <h2 className="text-base font-bold text-slate-900">
                Transport &amp; Pickup-Drop
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {pre.transportInfo}
              </p>
            </div>
          )}
        </div>

        {pre.holidayCalendarUrl && (
          <div>
            <a
              href={pre.holidayCalendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ borderRadius: "var(--radius)" }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-slate-300 text-slate-800 hover:bg-slate-50 transition"
            >
              <FiFileText className="w-4 h-4 text-slate-600" />
              <span>View Holiday Calendar</span>
              <FiExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>
        )}

        {testimonials.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Parent Testimonials
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t, idx) => (
                <blockquote
                  key={idx}
                  style={{ borderRadius: "var(--radius)" }}
                  className="bg-white border border-slate-200 p-5 space-y-3"
                >
                  <p className="text-sm text-slate-700 italic leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <footer className="text-xs font-semibold text-slate-900">
                    {t.parentName}
                    {t.childProgram && (
                      <span className="font-normal text-slate-500">
                        {" "}
                        — {t.childProgram} Parent
                      </span>
                    )}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  if (school.schoolType === "college") {
    const col = school.institutionContent?.college ?? {};
    const departments = col.departments ?? [];
    const stats = col.placementStats ?? [];
    const recruiters = col.topRecruiters ?? [];
    const research = col.researchHighlights ?? [];
    const committees = col.committees ?? [];
    const docs = col.accreditationDocs ?? [];

    return (
      <section className="py-14 max-w-6xl mx-auto px-4 space-y-12">
        <div>
          <span
            style={{ color: "var(--accent)" }}
            className="text-xs font-bold uppercase tracking-[0.2em]"
          >
            Placements, Accreditation &amp; Governance
          </span>
          <h1
            style={{
              fontFamily: `var(--font-heading), serif`,
              color: "var(--primary)",
            }}
            className="text-3xl sm:text-4xl font-bold mt-1"
          >
            Campus, Placements &amp; NAAC
          </h1>
          {col.affiliationDetails && (
            <p className="text-sm text-slate-600 mt-2">
              {col.affiliationDetails}
            </p>
          )}
          <div className="flex flex-wrap gap-2 mt-3 text-xs font-semibold">
            {col.naacGrade && (
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-800">
                NAAC Grade: {col.naacGrade}
              </span>
            )}
            {col.nirfRank && (
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-800">
                NIRF: {col.nirfRank}
              </span>
            )}
          </div>
        </div>

        {/* Prospectus & Calendar */}
        {(col.prospectusUrl || col.academicCalendarUrl) && (
          <div className="flex flex-wrap gap-3">
            {col.prospectusUrl && (
              <a
                href={col.prospectusUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--primary-foreground)",
                  borderRadius: "var(--radius)",
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold hover:opacity-90 transition"
              >
                <FiFileText className="w-4 h-4" />
                <span>Download Prospectus</span>
                <FiExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {col.academicCalendarUrl && (
              <a
                href={col.academicCalendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ borderRadius: "var(--radius)" }}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-slate-300 text-slate-800 hover:bg-slate-50 transition"
              >
                <FiFileText className="w-4 h-4 text-slate-600" />
                <span>Academic Calendar</span>
                <FiExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
            )}
          </div>
        )}

        {/* Academic Departments */}
        {departments.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Academic Departments
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((dept, idx) => (
                <div
                  key={idx}
                  style={{ borderRadius: "var(--radius)" }}
                  className="bg-white border border-slate-200 p-5 space-y-1.5"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    {dept.name}
                  </h3>
                  {dept.hodName && (
                    <p className="text-xs font-semibold text-slate-700">
                      HOD: {dept.hodName}
                    </p>
                  )}
                  {dept.description && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {dept.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Placements & Recruiters */}
        {(col.placementOverview ||
          stats.length > 0 ||
          recruiters.length > 0) && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Placements &amp; Internships
            </h2>
            {col.placementOverview && (
              <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                {col.placementOverview}
              </p>
            )}
            {stats.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((s, idx) => (
                  <div
                    key={idx}
                    style={{ borderRadius: "var(--radius)" }}
                    className="bg-white border border-slate-200 p-5"
                  >
                    <p
                      style={{ color: "var(--primary)" }}
                      className="text-2xl font-bold"
                    >
                      {s.value}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
            )}
            {recruiters.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {recruiters.map((r, idx) => (
                  <span
                    key={idx}
                    style={{ borderRadius: "var(--radius)" }}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-800"
                  >
                    {r}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Research & Publications */}
        {research.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Research &amp; Innovation
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {research.map((item, idx) => (
                <div
                  key={idx}
                  style={{ borderRadius: "var(--radius)" }}
                  className="bg-white border border-slate-200 p-5 space-y-1.5"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>
                  {item.summary && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.summary}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scholarships */}
        {col.scholarshipInfo && (
          <div
            style={{ borderRadius: "var(--radius)" }}
            className="bg-white border border-slate-200 p-6 space-y-2"
          >
            <h2 className="text-base font-bold text-slate-900">
              Scholarships &amp; Financial Aid
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {col.scholarshipInfo}
            </p>
          </div>
        )}

        {/* Statutory Committees */}
        {committees.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Anti-Ragging, Grievance &amp; Statutory Committees
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {committees.map((c, idx) => (
                <div
                  key={idx}
                  style={{ borderRadius: "var(--radius)" }}
                  className="bg-white border border-slate-200 p-5 space-y-1.5"
                >
                  <h3 className="text-sm font-bold text-slate-900">{c.name}</h3>
                  {c.contactOrUrl && (
                    <p className="text-xs font-semibold text-slate-700">
                      {c.contactOrUrl}
                    </p>
                  )}
                  {c.description && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {c.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NAAC / NIRF Disclosures */}
        {docs.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              NAAC / NIRF &amp; Accreditation Disclosures
            </h2>
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="bg-white border border-slate-200 divide-y divide-slate-200"
            >
              {docs.map((doc, idx) => (
                <div
                  key={idx}
                  className="p-4 flex items-center justify-between gap-4"
                >
                  <span className="text-sm font-semibold text-slate-900">
                    {doc.title}
                  </span>
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ borderRadius: "var(--radius)" }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-800 hover:bg-slate-50 transition shrink-0"
                  >
                    <FiFileText className="w-3.5 h-3.5 text-slate-600" />
                    <span>View PDF</span>
                    <FiExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  const k12 = school.institutionContent?.k12 ?? {};

  const docLinks = [
    { label: "Academic Calendar", url: k12.academicCalendarUrl },
    { label: "Examination Schedule", url: k12.examScheduleUrl },
    { label: "School Policies & Handbook", url: k12.handbookUrl },
  ].filter((d) => Boolean(d.url));

  const routes = k12.transportRoutes ?? [];
  const facilities = k12.facilities ?? [];
  const clubs = k12.clubsAndHouses ?? [];

  return (
    <section className="py-14 max-w-6xl mx-auto px-4 space-y-12">
      <div>
        <span
          style={{ color: "var(--accent)" }}
          className="text-xs font-bold uppercase tracking-[0.2em]"
        >
          Campus &amp; Student Life
        </span>
        <h1
          style={{
            fontFamily: `var(--font-heading), serif`,
            color: "var(--primary)",
          }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          Academics, Facilities &amp; Transport
        </h1>
        {(k12.boardName || k12.affiliationNumber) && (
          <p className="text-sm text-slate-600 mt-2">
            {[
              k12.boardName && `Affiliated to ${k12.boardName}`,
              k12.affiliationNumber &&
                `Affiliation No. ${k12.affiliationNumber}`,
            ]
              .filter(Boolean)
              .join(" • ")}
          </p>
        )}
      </div>

      {/* Curriculum & Assessment Overview */}
      {(k12.curriculumOverview || k12.reportCardNote || docLinks.length > 0) && (
        <div
          style={{ borderRadius: "var(--radius)" }}
          className="bg-white border border-slate-200 p-6 space-y-4"
        >
          {k12.curriculumOverview && (
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Curriculum Overview
              </h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                {k12.curriculumOverview}
              </p>
            </div>
          )}

          {k12.reportCardNote && (
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Assessment &amp; Report Cards
              </h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                {k12.reportCardNote}
              </p>
            </div>
          )}

          {docLinks.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-2">
              {docLinks.map((doc) => (
                <a
                  key={doc.label}
                  href={doc.url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ borderRadius: "var(--radius)" }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-800 hover:bg-slate-50 transition"
                >
                  <FiFileText className="w-3.5 h-3.5 text-slate-600" />
                  <span>{doc.label}</span>
                  <FiExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Facilities */}
      {facilities.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Library, Labs, Sports &amp; Facilities
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {facilities.map((fac, idx) => (
              <div
                key={idx}
                style={{ borderRadius: "var(--radius)" }}
                className="bg-white border border-slate-200 p-5 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-slate-900">{fac.name}</h3>
                {fac.description && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {fac.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clubs & Houses */}
      {clubs.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            School Clubs, Houses &amp; Extracurriculars
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clubs.map((item, idx) => (
              <div
                key={idx}
                style={{ borderRadius: "var(--radius)" }}
                className="bg-white border border-slate-200 p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    {item.name}
                  </h3>
                  <span
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "var(--accent-foreground)",
                      borderRadius: "var(--radius)",
                    }}
                    className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  >
                    {item.type}
                  </span>
                </div>
                {item.description && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transport Routes */}
      {routes.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Transport &amp; Bus Routes
          </h2>
          <div
            style={{ borderRadius: "var(--radius)" }}
            className="bg-white border border-slate-200 overflow-x-auto"
          >
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Major Stops</th>
                  <th className="px-4 py-3">Timing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {routes.map((r, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {r.routeName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.stops}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {r.timing || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export default function CampusPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          Loading campus info...
        </div>
      }
    >
      <CampusContent params={params} />
    </Suspense>
  );
}