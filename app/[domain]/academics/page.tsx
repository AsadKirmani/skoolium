import { Suspense } from "react";
import { FiBookOpen, FiExternalLink } from "react-icons/fi";
import { requirePublicPage } from "@/lib/guards";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function AcademicsContent({ params }: PageProps) {
  const { domain } = await params;
  const { school, tenantDb } = await requirePublicPage(domain, {
    module: "programs",
  });

  const programs = await tenantDb.orm.public.Programs.where({
    isPublished: true,
  })
    .orderBy([(p) => p.displayOrder.asc(), (p) => p.createdAt.desc()])
    .all();

  const COPY = {
    preschool: {
      eyebrow: "Early Years Learning",
      title: "Preschool Programmes",
      subtitle: "Explore Playgroup, Nursery, LKG, and UKG programmes at",
    },
    k12: {
      eyebrow: "Academics & Admissions",
      title: "Classes, Eligibility & Fee Structure",
      subtitle:
        "Explore academic wings, admission criteria, and fee summaries at",
    },
    college: {
      eyebrow: "Higher Education",
      title: "Courses & Programmes",
      subtitle: "Explore UG, PG, Diploma, and Certificate courses at",
    },
  }[school.schoolType];

  const grouped = new Map<string, typeof programs>();
  for (const item of programs) {
    const list = grouped.get(item.category) ?? [];
    list.push(item);
    grouped.set(item.category, list);
  }

  return (
    <section className="py-14 max-w-6xl mx-auto px-4 space-y-10">
      <div>
        <span
          style={{ color: "var(--accent)" }}
          className="text-xs font-bold uppercase tracking-[0.2em]"
        >
          {COPY.eyebrow}
        </span>
        <h1
          style={{
            fontFamily: `var(--font-heading), serif`,
            color: "var(--primary)",
          }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          {COPY.title}
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          {COPY.subtitle}{" "}
          <strong className="text-slate-900">{school.name}</strong>.
        </p>
      </div>

      {programs.length === 0 ? (
        <div
          style={{ borderRadius: "var(--radius)" }}
          className="bg-white border border-slate-200 p-8 text-center text-sm text-slate-500"
        >
          Academic class and fee details will be published soon.
        </div>
      ) : (
        <div className="space-y-10">
          {Array.from(grouped.entries()).map(([category, items]) => (
            <div key={category} className="space-y-4">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900 border-b border-slate-200 pb-2 w-full">
                <FiBookOpen
                  style={{ color: "var(--primary)" }}
                  className="w-4 h-4 shrink-0"
                />
                <span>{category}</span>
              </h2>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                  <article
                    key={item.id}
                    style={{ borderRadius: "var(--radius)" }}
                    className="bg-white border border-slate-200 p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {item.title}
                      </h3>
                      {item.feeSummary && (
                        <p
                          style={{ color: "var(--primary)" }}
                          className="text-sm font-bold"
                        >
                          {item.feeSummary}
                        </p>
                      )}
                      {item.eligibility && (
                        <p className="text-xs text-slate-600">
                          <strong className="text-slate-800">
                            Eligibility:
                          </strong>{" "}
                          {item.eligibility}
                        </p>
                      )}
                      {item.durationOrAge && (
                        <p className="text-xs text-slate-600">
                          <strong className="text-slate-800">
                            Age / Duration:
                          </strong>{" "}
                          {item.durationOrAge}
                        </p>
                      )}
                      {item.intake && (
                        <p className="text-xs text-slate-600">
                          <strong className="text-slate-800">Intake:</strong>{" "}
                          {item.intake}
                        </p>
                      )}
                      {item.description && (
                        <p className="text-xs text-slate-500 leading-relaxed pt-1">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {item.syllabusUrl && (
                      <a
                        href={item.syllabusUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline w-fit"
                        style={{ color: "var(--primary)" }}
                      >
                        <span>View Syllabus / Fee PDF</span>
                        <FiExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function AcademicsPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          Loading academics...
        </div>
      }
    >
      <AcademicsContent params={params} />
    </Suspense>
  );
}