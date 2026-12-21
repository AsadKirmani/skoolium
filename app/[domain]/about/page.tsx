import { Suspense } from "react";
import { requireTenantPage } from "@/lib/tenant";
import Image from "next/image";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function AboutContent({ params }: PageProps) {
  const { domain } = await params;
  const { school } = await requireTenantPage(domain);
  const about = school.institutionContent?.about;

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-12">
      {/* Header & History */}
      <section className="max-w-3xl">
        <span
          style={{ color: "var(--accent)" }}
          className="text-xs font-bold uppercase tracking-[0.2em]"
        >
          About Us
        </span>
        <h1
          style={{
            color: "var(--primary)",
            fontFamily: "var(--font-heading), serif",
          }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          {school.name}
        </h1>
        <p className="mt-4 text-slate-600 leading-relaxed whitespace-pre-line">
          {about?.history ||
            `${school.name} is committed to academic excellence, holistic development, and a safe learning environment.`}
        </p>
      </section>

      {/* Vision & Mission */}
      {(about?.vision || about?.mission) && (
        <section className="grid md:grid-cols-2 gap-6">
          {about?.vision && (
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="border border-slate-200 bg-slate-50/70 p-6"
            >
              <h2
                style={{
                  color: "var(--primary)",
                  fontFamily: "var(--font-heading), serif",
                }}
                className="text-xl font-bold"
              >
                Our Vision
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {about.vision}
              </p>
            </div>
          )}

          {about?.mission && (
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="border border-slate-200 bg-slate-50/70 p-6"
            >
              <h2
                style={{
                  color: "var(--primary)",
                  fontFamily: "var(--font-heading), serif",
                }}
                className="text-xl font-bold"
              >
                Our Mission
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {about.mission}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Principal / Director's Message */}
      {about?.principalMessage && (
        <section
          style={{ borderRadius: "var(--radius)" }}
          className="border border-slate-200 bg-white p-6 sm:p-8 grid md:grid-cols-[220px_1fr] gap-6 items-start"
        >
          <div className="space-y-2 text-center md:text-left">
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="w-44 h-52 mx-auto md:mx-0 bg-slate-100 overflow-hidden border border-slate-200"
            >
              {about.principalPhotoUrl ? (
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl">
                  <Image
                    src={about.principalPhotoUrl}
                    alt={about.principalName || "Principal"}
                    fill
                    sizes="(max-width: 768px) 100vw, 320px"
                    className="object-cover object-top"
                  />
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-slate-400">
                  {(about.principalName || "P").charAt(0)}
                </div>
              )}
            </div>
            {about.principalName && (
              <p className="font-bold text-slate-900 text-sm">
                {about.principalName}
              </p>
            )}
            <p className="text-xs text-slate-500">
              {about.principalTitle || "Principal"}
            </p>
          </div>

          <div>
            <span
              style={{ color: "var(--accent)" }}
              className="text-xs font-bold uppercase tracking-[0.2em]"
            >
              From the Desk of {about.principalTitle || "Principal"}
            </span>
            <p className="mt-3 text-slate-700 text-sm sm:text-base leading-relaxed whitespace-pre-line">
              {about.principalMessage}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

export default function AboutPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <AboutContent params={params} />
    </Suspense>
  );
}
