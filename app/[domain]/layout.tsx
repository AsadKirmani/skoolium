import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getSchoolByDomain } from "@/lib/tenant";
import { buildCssVariables } from "@/lib/theme-tokens";
import {
  isModuleAllowedForType,
  MODULE_LABELS,
  type SchoolModuleKey,
} from "@/lib/institution-capabilities";
import {
  PublicMobileNav,
  type PublicNavLink,
} from "@/components/public/mobile-nav";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ domain: string }>;
}

export async function generateMetadata({
  params,
}: LayoutProps): Promise<Metadata> {
  await connection();
  const { domain } = await params;
  const school = await getSchoolByDomain(domain);

  if (!school) return { title: "School Not Found" };

  return {
    title: `${school.name} | Official Website`,
    description: `${school.name} — ${school.address ?? "Admissions, Notices & Campus Life"}`,
  };
}

async function SchoolLayoutContent({ children, params }: LayoutProps) {
  const { domain } = await params;
  const [school, headersList] = await Promise.all([
    getSchoolByDomain(domain),
    headers(),
  ]);

  if (!school) notFound();
  const rawMapUrl = school.institutionContent?.mapEmbedUrl;
  const validMapUrl =
    rawMapUrl?.startsWith("https://www.google.com/maps/embed") ||
    rawMapUrl?.startsWith("https://maps.google.com/maps?")
      ? rawMapUrl
      : null;

  const basePath = headersList.get("x-tenant-prefix") ?? "";
  const to = (path: string) =>
    path === "/" ? basePath || "/" : `${basePath}${path}`;

  const { themeConfig, enabledModules, schoolType } = school;
  const cssVars = buildCssVariables(themeConfig?.tokens);
  const canShowOptional = (mod: SchoolModuleKey) =>
    isModuleAllowedForType(schoolType, mod) && Boolean(enabledModules[mod]);

  const hiddenNav = new Set<string>(
    (school.institutionContent as { hiddenNavModules?: string[] } | null)
      ?.hiddenNavModules ?? [],
  );

  const navLinks: PublicNavLink[] = [
    { href: to("/"), label: "Home" },
    ...(!hiddenNav.has("about")
      ? [{ href: to("/about"), label: "About" }]
      : []),
    ...(!hiddenNav.has("contact")
      ? [{ href: to("/contact"), label: "Contact" }]
      : []),
    ...(!hiddenNav.has("notices")
      ? [{ href: to("/#notices"), label: "Notices" }]
      : []),
    ...(!hiddenNav.has("programs")
      ? [{ href: to("/academics"), label: MODULE_LABELS[schoolType].programs }]
      : []),
    ...(!hiddenNav.has("faculty")
      ? [{ href: to("/faculty"), label: MODULE_LABELS[schoolType].faculty }]
      : []),
    ...(!hiddenNav.has("campusLife")
      ? [{ href: to("/campus"), label: MODULE_LABELS[schoolType].campusLife }]
      : []),
    ...(canShowOptional("achievements") && !hiddenNav.has("achievements")
      ? [{ href: to("/#achievements"), label: "Toppers" }]
      : []),
    ...(!hiddenNav.has("gallery")
      ? [{ href: to("/gallery"), label: "Gallery" }]
      : []),
    ...(!hiddenNav.has("admissionCrm")
      ? [{ href: to("/admission"), label: "Admissions", isPrimary: true }]
      : []),
  ];

  return (
    <div
      style={cssVars}
      className="min-h-screen flex flex-col bg-white text-slate-900"
    >
      {/* Top Info Bar */}
      <div
        style={{
          backgroundColor: "var(--primary)",
          color: "var(--primary-foreground)",
        }}
        className="text-xs py-2"
      >
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            {school.phone && <span>{school.phone}</span>}
            {school.email && (
              <span className="hidden sm:inline">{school.email}</span>
            )}
          </div>
          <div className="flex items-center gap-4">
            {canShowOptional("tcVerification") && (
              <Link
                href={to("/tc-verification")}
                className="hover:underline underline-offset-2"
              >
                TC Verification
              </Link>
            )}
            {canShowOptional("mandatoryDisclosure") && (
              <Link
                href={to("/disclosure")}
                className="hover:underline underline-offset-2"
              >
                Mandatory Disclosure
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href={to("/")} className="flex items-center gap-3">
            {school.logoUrl ? (
              <img
                src={school.logoUrl}
                alt={school.name}
                className="w-10 h-10 object-contain"
              />
            ) : (
              <div
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--primary-foreground)",
                  borderRadius: "var(--radius)",
                }}
                className="w-10 h-10 font-bold flex items-center justify-center"
              >
                {school.name.charAt(0)}
              </div>
            )}
            <span
              style={{
                fontFamily: `var(--font-heading), serif`,
                color: "var(--primary)",
              }}
              className="font-bold text-lg leading-tight"
            >
              {school.name}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
            {navLinks.map((item) =>
              item.isPrimary ? (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-foreground)",
                    borderRadius: "var(--radius)",
                  }}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider hover:opacity-90 transition"
                >
                  {item.label}
                </Link>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className="hover:opacity-80 transition"
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          <PublicMobileNav links={navLinks} />
        </div>
      </header>

      {school.marqueeText && (
        <div
          style={{
            backgroundColor: "var(--accent)",
            color: "var(--accent-foreground)",
          }}
          className="py-2 text-xs font-semibold text-center px-4"
        >
          {school.marqueeText}
        </div>
      )}

      {/* Page Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer
        style={{
          backgroundColor: "var(--primary)",
          color: "var(--primary-foreground)",
        }}
        className="py-10 mt-16"
      >
        <div className="max-w-6xl mx-auto px-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div>
            <h3
              style={{ fontFamily: `var(--font-heading), serif` }}
              className="font-bold text-base"
            >
              {school.name}
            </h3>
            {school.address && (
              <p className="mt-2 opacity-85">{school.address}</p>
            )}
          </div>
          <div>
            <h4 className="font-bold uppercase text-xs tracking-wider mb-2 opacity-90">
              Timings
            </h4>
            {school.timings?.summer && (
              <p className="opacity-85">Summer: {school.timings.summer}</p>
            )}
            {school.timings?.winter && (
              <p className="opacity-85">Winter: {school.timings.winter}</p>
            )}
          </div>
          <div>
            <h4 className="font-bold uppercase text-xs tracking-wider mb-2 opacity-90">
              Contact
            </h4>
            {school.phone && (
              <p className="opacity-85">Phone: {school.phone}</p>
            )}
            {school.email && (
              <p className="opacity-85">Email: {school.email}</p>
            )}
          </div>
          {validMapUrl && (
            <div>
              <h4 className="font-bold uppercase text-xs tracking-wider mb-2 opacity-90">
                Location
              </h4>
              <div
                style={{ borderRadius: "var(--radius)" }}
                className="overflow-hidden h-32 bg-white/10"
              >
                <iframe
                  src={validMapUrl}
                  title={`${school.name} Map`}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}

export default function SchoolLayout({ children, params }: LayoutProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SchoolLayoutContent params={params}>{children}</SchoolLayoutContent>
    </Suspense>
  );
}
