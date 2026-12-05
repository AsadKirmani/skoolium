import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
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
  const school = await getSchoolByDomain(domain);

  if (!school) notFound();

  const { themeConfig, enabledModules, schoolType } = school;
  const cssVars = buildCssVariables(themeConfig?.tokens);
  const canShow = (mod: SchoolModuleKey) =>
    isModuleAllowedForType(schoolType, mod) && enabledModules[mod];
  const navLinks: PublicNavLink[] = [
    { href: "/", label: "Home" },
    { href: "/#notices", label: "Notices" },
    ...(canShow("programs")
      ? [{ href: "/academics", label: MODULE_LABELS[schoolType].programs }]
      : []),
    ...(canShow("faculty")
      ? [{ href: "/faculty", label: MODULE_LABELS[schoolType].faculty }]
      : []),
    ...(canShow("campusLife")
      ? [{ href: "/campus", label: MODULE_LABELS[schoolType].campusLife }]
      : []),
    ...(canShow("achievements")
      ? [{ href: "/#achievements", label: "Toppers" }]
      : []),
    { href: "/gallery", label: "Gallery" },
    ...(canShow("admissionCrm")
      ? [{ href: "/admission", label: "Admissions", isPrimary: true }]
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
            {canShow("tcVerification") && (
              <Link
                href="/tc-verification"
                className="hover:underline underline-offset-2"
              >
                TC Verification
              </Link>
            )}
            {canShow("mandatoryDisclosure") && (
              <Link
                href="/disclosure"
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
          <Link href="/" className="flex items-center gap-3">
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
            <Link href="/" className="hover:opacity-80 transition">
              Home
            </Link>
            <Link href="/#notices" className="hover:opacity-80 transition">
              Notices
            </Link>
            {canShow("programs") && (
              <Link href="/academics" className="hover:opacity-80 transition">
                {MODULE_LABELS[schoolType].programs}
              </Link>
            )}
            {canShow("faculty") && (
              <Link href="/faculty" className="hover:opacity-80 transition">
                {MODULE_LABELS[schoolType].faculty}
              </Link>
            )}
            {canShow("campusLife") && (
              <Link href="/campus" className="hover:opacity-80 transition">
                {MODULE_LABELS[schoolType].campusLife}
              </Link>
            )}
            {canShow("achievements") && (
              <Link
                href="/#achievements"
                className="hover:opacity-80 transition"
              >
                Toppers
              </Link>
            )}
            <Link href="/gallery" className="hover:opacity-80 transition">
              Gallery
            </Link>
            {canShow("admissionCrm") && (
              <Link
                href="/admission"
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--primary-foreground)",
                  borderRadius: "var(--radius)",
                }}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider hover:opacity-90 transition"
              >
                Admissions
              </Link>
            )}
          </nav>
          <PublicMobileNav links={navLinks} />
        </div>
      </header>

      {/* Optional Marquee */}
      {canShow("marquee") && school.marqueeText && (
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
        <div className="max-w-6xl mx-auto px-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-8 text-sm">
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
