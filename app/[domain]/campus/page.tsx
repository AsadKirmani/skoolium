import { Suspense } from "react";
import { FiExternalLink, FiFileText } from "react-icons/fi";
import { requireTenantPage } from "@/lib/tenant";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function CampusContent({ params }: PageProps) {
  const { domain } = await params;
  const school = await requireTenantPage(domain, "campusLife");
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
          style={{ fontFamily: `var(--font-heading), serif`, color: "var(--primary)" }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          Academics, Facilities &amp; Transport
        </h1>
        {(k12.boardName || k12.affiliationNumber) && (
          <p className="text-sm text-slate-600 mt-2">
            {[
              k12.boardName && `Affiliated to ${k12.boardName}`,
              k12.affiliationNumber && `Affiliation No. ${k12.affiliationNumber}`,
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
              <h2 className="text-base font-bold text-slate-900">Curriculum Overview</h2>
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
                  <p className="text-xs text-slate-600 leading-relaxed">{fac.description}</p>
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
                  <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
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
                  <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transport Routes */}
      {routes.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Transport &amp; Bus Routes</h2>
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
                    <td className="px-4 py-3 font-semibold text-slate-900">{r.routeName}</td>
                    <td className="px-4 py-3 text-slate-600">{r.stops}</td>
                    <td className="px-4 py-3 text-slate-600">{r.timing || "—"}</td>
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
    <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">Loading campus info...</div>}>
      <CampusContent params={params} />
    </Suspense>
  );
}