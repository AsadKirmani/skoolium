import { Suspense } from "react";
import Link from "next/link";
import { FiUsers, FiFileText, FiImage, FiSettings, FiLogOut, FiHome } from "react-icons/fi";
import { getSession } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: FiHome },
  { href: "/admin/crm", label: "CRM", icon: FiUsers },
  { href: "/admin/cms/notices", label: "Notices", icon: FiFileText },
  { href: "/admin/cms/gallery", label: "Gallery", icon: FiImage },
  { href: "/admin/settings", label: "Settings", icon: FiSettings },
];

async function AdminShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  // Unauthenticated state (e.g. /admin/login)
  if (!session) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 bg-slate-900 text-slate-200 flex-col justify-between p-4 shrink-0">
        <div>
          <div className="pb-4 border-b border-slate-800">
            <p className="font-bold text-white text-sm truncate">{session.name}</p>
            <p className="text-[11px] text-slate-400 uppercase tracking-wider mt-0.5">
              {session.role}
            </p>
          </div>

          <nav className="mt-5 space-y-1 text-sm">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-slate-800 transition"
                >
                  <Icon className="shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition cursor-pointer"
          >
            <FiLogOut className="shrink-0" />
            <span>Logout</span>
          </button>
        </form>
      </aside>

      {/* Mobile Top Header & Scrollable Nav */}
      <div className="md:hidden sticky top-0 z-30 bg-slate-900 text-slate-200 border-b border-slate-800">
        <div className="px-4 h-13 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-white text-sm truncate">{session.name}</p>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider">
              {session.role}
            </p>
          </div>

          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 rounded-md cursor-pointer"
            >
              <FiLogOut />
              <span>Logout</span>
            </button>
          </form>
        </div>

        <nav className="px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800/80 hover:bg-slate-800 text-slate-200 whitespace-nowrap shrink-0 transition"
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-x-auto">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}