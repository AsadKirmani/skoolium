import { Suspense } from "react";
import { FiMapPin, FiPhone, FiMail, FiClock } from "react-icons/fi";
import { requireTenantPage } from "@/lib/tenant";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function ContactContent({ params }: PageProps) {
  const { domain } = await params;
  const { school } = await requireTenantPage(domain);
  const rawMapUrl = school.institutionContent.mapEmbedUrl;
  const validMapUrl =
  rawMapUrl?.startsWith("https://www.google.com/maps/embed") ||
  rawMapUrl?.startsWith("https://maps.google.com/maps?")
    ? rawMapUrl
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-10">
      <div>
        <span
          style={{ color: "var(--accent)" }}
          className="text-xs font-bold uppercase tracking-[0.2em]"
        >
          Get in Touch
        </span>
        <h1
          style={{
            color: "var(--primary)",
            fontFamily: "var(--font-heading), serif",
          }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          Contact {school.name}
        </h1>
      </div>

      <div className="grid lg:grid-cols-2 gap-8 items-start">
        {/* Contact Details */}
        <div className="space-y-4">
          {school.address && (
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="border border-slate-200 p-5 flex items-start gap-3.5"
            >
              <FiMapPin className="w-5 h-5 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Campus Address
                </h2>
                <p className="mt-1 text-sm text-slate-800">{school.address}</p>
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            {school.phone && (
              <div
                style={{ borderRadius: "var(--radius)" }}
                className="border border-slate-200 p-5 flex items-start gap-3"
              >
                <FiPhone className="w-5 h-5 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Phone
                  </h2>
                  <a
                    href={`tel:${school.phone}`}
                    className="mt-1 block text-sm font-semibold text-slate-900 hover:underline"
                  >
                    {school.phone}
                  </a>
                </div>
              </div>
            )}

            {school.email && (
              <div
                style={{ borderRadius: "var(--radius)" }}
                className="border border-slate-200 p-5 flex items-start gap-3"
              >
                <FiMail className="w-5 h-5 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Email
                  </h2>
                  <a
                    href={`mailto:${school.email}`}
                    className="mt-1 block text-sm font-semibold text-slate-900 hover:underline break-all"
                  >
                    {school.email}
                  </a>
                </div>
              </div>
            )}
          </div>

          {(school.timings?.summer || school.timings?.winter) && (
            <div
              style={{ borderRadius: "var(--radius)" }}
              className="border border-slate-200 p-5 flex items-start gap-3.5"
            >
              <FiClock className="w-5 h-5 mt-0.5 shrink-0" style={{ color: "var(--primary)" }} />
              <div className="text-sm text-slate-800 space-y-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Office &amp; School Timings
                </h2>
                {school.timings?.summer && <p>Summer: {school.timings.summer}</p>}
                {school.timings?.winter && <p>Winter: {school.timings.winter}</p>}
              </div>
            </div>
          )}
        </div>

        {/* Google Maps Embed */}
        <div
          style={{ borderRadius: "var(--radius)" }}
          className="border border-slate-200 overflow-hidden bg-slate-100 h-80 lg:h-[360px]"
        >
          {validMapUrl ? (
            <iframe
              src={validMapUrl}
              title={`${school.name} Location Map`}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 px-4 text-center">
              Google Map embed URL not configured yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ContactPage({ params }: PageProps) {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">Loading...</div>}>
      <ContactContent params={params} />
    </Suspense>
  );
}