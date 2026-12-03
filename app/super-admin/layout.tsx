import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { FiGrid, FiLogOut } from "react-icons/fi";
import { getSession } from "@/lib/auth";


async function SuperAdminGuard({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="font-bold text-sm tracking-wide">
              SchoolCMS <span className="text-amber-400">Super Admin</span>
            </span>
            <Link
              href="/super-admin/schools"
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
            >
              <FiGrid /> Schools
            </Link>
          </div>

          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              <FiLogOut /> Logout
            </button>
          </form>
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