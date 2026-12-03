import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { schools } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { buildCssVariables } from "@/lib/theme-tokens";
import AdminSidebar from "@/components/admin/sidebar";

async function AdminShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!session) {
    return <>{children}</>;
  }

  let cssVars: React.CSSProperties = {};
  let schoolName = "School Admin";

  if (session.schoolId) {
    const [school] = await db
      .select({
        name: schools.name,
        themeConfig: schools.themeConfig,
      })
      .from(schools)
      .where(eq(schools.id, session.schoolId))
      .limit(1);

    if (school?.name) {
      schoolName = school.name;
    }

    if (school?.themeConfig?.tokens) {
      cssVars = buildCssVariables(school.themeConfig.tokens);
    }
  }

  return (
    <div style={cssVars} className="min-h-screen bg-slate-50">
      <AdminSidebar schoolName={schoolName} userEmail={session.email} />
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