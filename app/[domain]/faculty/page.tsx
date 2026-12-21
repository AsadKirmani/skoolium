import { Suspense } from "react";
import { requireTenantPage } from "@/lib/tenant";
import Image from "next/image";

interface PageProps {
  params: Promise<{ domain: string }>;
}

const HONORIFICS = new Set([
  "prof",
  "dr",
  "mr",
  "mrs",
  "ms",
  "miss",
  "er",
  "shri",
  "smt",
  "md",
  "sir",
]);

function getInitials(name: string) {
  const parts = name
    .replace(/[().]/g, " ")
    .split(/\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && !HONORIFICS.has(p.toLowerCase()));

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  const first = parts[0][0] ?? "";
  const last = parts[parts.length - 1][0] ?? "";
  return (first + last).toUpperCase();
}

async function FacultyContent({ params }: PageProps) {
  const { domain } = await params;
  const { school, tenantDb } = await requireTenantPage(domain, "faculty");

  const members = await tenantDb.orm.public.Faculty.where({
    isPublished: true,
  })
    .orderBy([(f) => f.displayOrder.asc(), (f) => f.createdAt.desc()])
    .all();

  return (
    <section className="py-14 max-w-6xl mx-auto px-4 space-y-8">
      <div>
        <span
          style={{ color: "var(--accent)" }}
          className="text-xs font-bold uppercase tracking-[0.2em]"
        >
          Our Educators
        </span>
        <h1
          style={{
            fontFamily: `var(--font-heading), serif`,
            color: "var(--primary)",
          }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          Faculty Directory
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Meet the teachers and mentors guiding students at{" "}
          <strong className="text-slate-900">{school.name}</strong>.
        </p>
      </div>

      {members.length === 0 ? (
        <div
          style={{ borderRadius: "var(--radius)" }}
          className="bg-white border border-slate-200 p-8 text-center text-sm text-slate-500"
        >
          Faculty profiles will be updated soon.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <article
              key={member.id}
              style={{ borderRadius: "var(--radius)" }}
              className="bg-white border border-slate-200 p-5 space-y-3"
            >
              <div className="flex items-center gap-3.5">
                {member.photoUrl ? (
                  <Image
                    src={member.photoUrl}
                    alt={member.name}
                    width={56}
                    height={56}
                    className="size-14 shrink-0 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div
                    style={{
                      backgroundColor: "var(--primary)",
                      color: "var(--primary-foreground)",
                    }}
                    className="w-14 h-14 rounded-full font-bold text-base flex items-center justify-center shrink-0"
                  >
                    {getInitials(member.name)}
                  </div>
                )}

                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 truncate">
                    {member.name}
                  </h2>
                  <p
                    style={{ color: "var(--primary)" }}
                    className="text-xs font-semibold"
                  >
                    {member.designation}
                  </p>
                  {member.department && (
                    <p className="text-xs text-slate-500">
                      {member.department}
                    </p>
                  )}
                </div>
              </div>

              {(member.qualification || member.experience) && (
                <p className="text-xs text-slate-600 border-t border-slate-100 pt-2.5">
                  {[member.qualification, member.experience]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
              )}

              {member.bio && (
                <p className="text-xs text-slate-500 leading-relaxed">
                  {member.bio}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default function FacultyPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          Loading faculty...
        </div>
      }
    >
      <FacultyContent params={params} />
    </Suspense>
  );
}
