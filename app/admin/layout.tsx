import { Suspense } from "react";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { buildCssVariables, type TenantThemeConfig } from "@/lib/theme-tokens";
import AdminSidebar from "@/components/admin/sidebar";
import type { Metadata } from "next";
import { connection } from "next/server";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const session = await getSession();

  let schoolName = "School Admin";
  let logoUrl: string | null = null;

  if (session?.schoolId) {
    const school = await db.orm.public.Schools.select("name", "logoUrl")
      .where({ id: session.schoolId })
      .first();

    if (school?.name) schoolName = school.name;
    if (school?.logoUrl) logoUrl = school.logoUrl;
  }

  return {
    title: {
      default: `${schoolName} — Admin`,
      template: `%s | ${schoolName} Admin`,
    },
    description: `Admin dashboard for ${schoolName}`,
    robots: { index: false, follow: false },
    ...(logoUrl ? { icons: { icon: logoUrl } } : {}),
  };
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!session) {
    return <>{children}</>;
  }

  let cssVars: React.CSSProperties = {};
  let schoolName = "School Admin";

  if (session.schoolId) {
    const school = await db.orm.public.Schools.select("name", "themeConfig")
      .where({ id: session.schoolId })
      .first();

    if (school?.name) {
      schoolName = school.name;
    }

    const themeConfig = school?.themeConfig as TenantThemeConfig | null;
    if (themeConfig?.tokens) {
      cssVars = buildCssVariables(themeConfig.tokens);
    }
  }

  return (
    <div style={cssVars} className="min-h-screen bg-slate-50">
      <AdminSidebar schoolName={schoolName} userEmail={session.email} schoolType={session.schoolType ?? "k12"} />
      <main className="lg:pl-64 min-h-screen">
        <div className="p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
