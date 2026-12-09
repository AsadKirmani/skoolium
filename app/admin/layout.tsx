import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import {
  buildCssVariables,
  type SchoolType,
  type TenantThemeConfig,
} from "@/lib/theme-tokens";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { EnabledModules } from "@/types/school";
import AdminSidebar from "@/components/admin/sidebar";

export const dynamic = "force-dynamic";

function isSafeIconUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  if (url.startsWith("/")) return !url.startsWith("//");
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const session = await getSession();

  let schoolName = "School Admin";
  let logoUrl: string | null = null;

  if (session && session.role !== "super_admin" && session.schoolId) {
    const school = await db.orm.public.Schools.select(
      "name",
      "logoUrl",
      "isActive",
    )
      .where({ id: session.schoolId })
      .first();

    if (school?.isActive) {
      if (school.name) schoolName = school.name;
      if (isSafeIconUrl(school.logoUrl)) logoUrl = school.logoUrl;
    }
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
    redirect("/login");
  }

  if (session.role === "super_admin") {
    if (session.schoolId === null) {
      redirect("/super-admin");
    }
    redirect("/login");
  }

  if (!session.schoolId) {
    redirect("/login");
  }

  const school = await db.orm.public.Schools.select(
    "name",
    "schoolType",
    "isActive",
    "themeConfig",
    "enabledModules",
  )
    .where({ id: session.schoolId })
    .first();

  if (!school || !school.isActive) {
    redirect("/login");
  }

  let cssVars: React.CSSProperties = {};
  const themeConfig = school.themeConfig as TenantThemeConfig | null;
  if (
    themeConfig &&
    typeof themeConfig === "object" &&
    themeConfig.tokens &&
    typeof themeConfig.tokens === "object"
  ) {
    cssVars = buildCssVariables(themeConfig.tokens);
  }

  const liveSchoolType = (school.schoolType ??
    session.schoolType ??
    "k12") as SchoolType;

  const enabledModules = sanitizeEnabledModules(
    liveSchoolType,
    school.enabledModules as Partial<EnabledModules> | null,
  );

  return (
    <div style={cssVars} className="min-h-screen bg-slate-50">
      <AdminSidebar
        schoolName={school.name}
        userEmail={session.email}
        schoolType={liveSchoolType}
        role={session.role}
        enabledModules={enabledModules}
      />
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