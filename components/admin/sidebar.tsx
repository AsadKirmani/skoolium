"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FiHome,
  FiUsers,
  FiFileText,
  FiImage,
  FiAward,
  FiSettings,
  FiLogOut,
  FiMenu,
  FiX,
  FiFile,
  FiBookOpen,
  FiUserCheck,
  FiCompass,
  FiInfo,
} from "react-icons/fi";
import { AiFillTrophy } from "react-icons/ai";
import type { UserRole } from "@/lib/auth";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import {
  isModuleAllowedForType,
  MODULE_LABELS,
  type SchoolModuleKey,
} from "@/lib/institution-capabilities";

type TenantStaffRole = Exclude<UserRole, "super_admin">;

export interface AdminSidebarProps {
  schoolName?: string;
  schoolType?: SchoolType;
  userEmail?: string;
  role?: UserRole;
  enabledModules?: Partial<EnabledModules>;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: readonly TenantStaffRole[];
  requiredModule?: SchoolModuleKey;
}

const ALL_TENANT_ROLES: readonly TenantStaffRole[] = [
  "school_admin",
  "cms_manager",
  "crm_manager",
];
const CMS_ROLES: readonly TenantStaffRole[] = ["school_admin", "cms_manager"];
const CRM_ROLES: readonly TenantStaffRole[] = ["school_admin", "crm_manager"];
const ADMIN_ONLY: readonly TenantStaffRole[] = ["school_admin"];

const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin",
    label: "Overview",
    icon: FiHome,
    allowedRoles: ALL_TENANT_ROLES,
  },
  {
    href: "/admin/crm",
    label: "CRM",
    icon: FiUsers,
    allowedRoles: CRM_ROLES,
    requiredModule: "admissionCrm",
  },
  {
    href: "/admin/cms/about",
    label: "About",
    icon: FiInfo,
    allowedRoles: CMS_ROLES,
  },
  {
    href: "/admin/cms/notices",
    label: "Notices",
    icon: FiFileText,
    allowedRoles: CMS_ROLES,
  },
  {
    href: "/admin/cms/gallery",
    label: "Gallery",
    icon: FiImage,
    allowedRoles: CMS_ROLES,
  },
  {
    href: "/admin/cms/programs",
    label: "Classes & Fees",
    icon: FiBookOpen,
    allowedRoles: CMS_ROLES,
    requiredModule: "programs",
  },
  {
    href: "/admin/cms/faculty",
    label: "Faculty",
    icon: FiUserCheck,
    allowedRoles: CMS_ROLES,
    requiredModule: "faculty",
  },
  {
    href: "/admin/cms/campus-life",
    label: "Campus & Info",
    icon: FiCompass,
    allowedRoles: CMS_ROLES,
    requiredModule: "campusLife",
  },
  {
    href: "/admin/cms/achievements",
    label: "Achievements",
    icon: AiFillTrophy,
    allowedRoles: CMS_ROLES,
    requiredModule: "achievements",
  },
  {
    href: "/admin/cms/disclosure",
    label: "Disclosure",
    icon: FiFile,
    allowedRoles: CMS_ROLES,
    requiredModule: "mandatoryDisclosure",
  },
  {
    href: "/admin/cms/tc",
    label: "TC Records",
    icon: FiAward,
    allowedRoles: CMS_ROLES,
    requiredModule: "tcVerification",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    icon: FiSettings,
    allowedRoles: ADMIN_ONLY,
  },
];

export default function AdminSidebar({
  schoolName = "School Admin",
  schoolType,
  userEmail,
  role,
  enabledModules,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (role && role !== "super_admin" && !item.allowedRoles.includes(role)) {
      return false;
    }

    if (item.requiredModule) {
      if (
        schoolType &&
        !isModuleAllowedForType(schoolType, item.requiredModule)
      ) {
        return false;
      }
      if (
        enabledModules &&
        enabledModules[item.requiredModule] === false
      ) {
        return false;
      }
    }

    return true;
  });

  const sidebarBody = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1">
          <p
            style={{ color: "var(--accent, #92400e)" }}
            className="text-[10px] font-bold uppercase tracking-[0.2em]"
          >
            Admin Console
          </p>
          <p
            style={{
              color: "var(--primary, #112b4f)",
              fontFamily: "var(--font-heading), serif",
            }}
            className="text-base font-bold mt-0.5 truncate"
          >
            {schoolName}
          </p>
          {userEmail && (
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {userEmail}
            </p>
          )}
        </div>

        <nav aria-label="Admin Navigation" className="space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            const resolvedLabel =
              schoolType &&
              (item.requiredModule === "programs" ||
                item.requiredModule === "faculty" ||
                item.requiredModule === "campusLife")
                ? MODULE_LABELS[schoolType][item.requiredModule]
                : item.label;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                style={{
                  borderRadius: "var(--radius, 0.375rem)",
                }}
                className={`flex items-center gap-3 px-3 py-2.5 text-xs font-semibold border transition outline-none focus:outline-none ${
                  active
                    ? "bg-slate-900 text-white border-slate-900 ring-2 ring-slate-900/15"
                    : "border-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus-visible:border-slate-400 focus-visible:ring-2 focus-visible:ring-slate-900/15"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{resolvedLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200">
        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 outline-none focus:outline-none focus-visible:border-red-500 focus-visible:ring-2 focus-visible:ring-red-500/20 disabled:opacity-50 transition cursor-pointer"
        >
          <FiLogOut className="w-4 h-4 shrink-0" />
          <span>{loggingOut ? "Signing Out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <span
          style={{
            color: "var(--primary, #112b4f)",
            fontFamily: "var(--font-heading), serif",
          }}
          className="text-sm font-bold truncate"
        >
          {schoolName}
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="p-2 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 outline-none focus:outline-none focus:border-[var(--primary,#112b4f)] focus:ring-2 focus:ring-[var(--primary,#112b4f)]/20 cursor-pointer"
        >
          {mobileOpen ? (
            <FiX className="w-4 h-4" />
          ) : (
            <FiMenu className="w-4 h-4" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/40"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-64 h-full bg-white border-r border-slate-200 shadow-xl overflow-y-auto"
          >
            {sidebarBody}
          </aside>
        </div>
      )}

      <aside className="hidden lg:block lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-white border-r border-slate-200 overflow-y-auto z-20">
        {sidebarBody}
      </aside>
    </>
  );
}