import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { AdminThemeProvider } from "@/components/admin/admin-theme-provider";
import { SuperAdminHeader } from "@/components/super-admin/super-admin-header";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Super Admin — Skoolium",
    template: "%s | Super Admin",
  },
  description: "Platform administration and multi-tenant school management.",
  robots: {
    index: false,
    follow: false,
  },
};

async function SuperAdminGuard({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    redirect("/login");
  }

  return (
    <AdminThemeProvider>
      <div className="admin-theme min-h-screen flex flex-col bg-background text-foreground antialiased">
        <SuperAdminHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </AdminThemeProvider>
  );
}

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={<div className="admin-theme min-h-screen bg-background" />}
    >
      <SuperAdminGuard>{children}</SuperAdminGuard>
    </Suspense>
  );
}