import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { LogoutButton } from "@/components/auth/logout-button";
import type { Metadata } from "next";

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
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="font-bold text-sm tracking-wide">
              Skoolium <span className="text-amber-400">Super Admin</span>
            </span>
            <Link
              href="/super-admin"
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
            >
              Dashboard
            </Link>
            <Link
              href="/super-admin/schools"
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
            >
              Schools
            </Link>
          </div>

          <LogoutButton />
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">{children}</main>
    </div>
  );
}

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading...</div>}>
      <SuperAdminGuard>{children}</SuperAdminGuard>
    </Suspense>
  );
}