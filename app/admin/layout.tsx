import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { controlDb } from "@/lib/prisma/resolver";
import { getSession } from "@/lib/auth";
import type { SchoolType } from "@/lib/theme-tokens";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { EnabledModules } from "@/types/school";
import AdminShell from "@/components/admin/admin-shell";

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
    const school = await controlDb.orm.public.Schools.select(
      "name",
      "logoUrl",
      "isActive",
      "provisioningStatus",
    )
      .where({ id: session.schoolId })
      .first();

    if (school?.isActive && school.provisioningStatus === "active") {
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

async function AdminLayoutContent({ children }: { children: React.ReactNode }) {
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

  const school = await controlDb.orm.public.Schools.select(
    "name",
    "logoUrl",
    "schoolType",
    "isActive",
    "provisioningStatus",
    "enabledModules",
  )
    .where({ id: session.schoolId })
    .first();

  if (!school || !school.isActive || school.provisioningStatus !== "active") {
    redirect("/login");
  }

  const liveSchoolType = (school.schoolType ??
    session.schoolType ??
    "k12") as SchoolType;

  const enabledModules = sanitizeEnabledModules(
    liveSchoolType,
    school.enabledModules as Partial<EnabledModules> | null,
  );

  return (
    <AdminShell
      schoolName={school.name}
      schoolType={liveSchoolType}
      userEmail={session.email}
      schoolLogoUrl={isSafeIconUrl(school.logoUrl) ? school.logoUrl : null}
      role={session.role}
      enabledModules={enabledModules}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={<div className="admin-theme min-h-screen bg-background" />}
    >
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}