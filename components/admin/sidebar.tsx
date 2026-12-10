"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Award,
  BookOpen,
  Compass,
  FileCheck,
  FileText,
  Home,
  Images,
  Info,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  Trophy,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { cn } from "cn";
import type { UserRole } from "@/lib/auth";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import {
  isModuleAllowedForType,
  MODULE_LABELS,
  type SchoolModuleKey,
} from "@/lib/institution-capabilities";
import { Button } from "@/components/ui/button";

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
  group: "workspace" | "content" | "system";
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
    icon: Home,
    group: "workspace",
    allowedRoles: ALL_TENANT_ROLES,
  },
  {
    href: "/admin/crm",
    label: "Admissions CRM",
    icon: Users,
    group: "workspace",
    allowedRoles: CRM_ROLES,
    requiredModule: "admissionCrm",
  },
  {
    href: "/admin/cms/about",
    label: "About",
    icon: Info,
    group: "content",
    allowedRoles: CMS_ROLES,
  },
  {
    href: "/admin/cms/notices",
    label: "Notices",
    icon: FileText,
    group: "content",
    allowedRoles: CMS_ROLES,
  },
  {
    href: "/admin/cms/gallery",
    label: "Gallery",
    icon: Images,
    group: "content",
    allowedRoles: CMS_ROLES,
  },
  {
    href: "/admin/cms/programs",
    label: "Classes & Fees",
    icon: BookOpen,
    group: "content",
    allowedRoles: CMS_ROLES,
    requiredModule: "programs",
  },
  {
    href: "/admin/cms/faculty",
    label: "Faculty",
    icon: UserCheck,
    group: "content",
    allowedRoles: CMS_ROLES,
    requiredModule: "faculty",
  },
  {
    href: "/admin/cms/campus-life",
    label: "Campus & Info",
    icon: Compass,
    group: "content",
    allowedRoles: CMS_ROLES,
    requiredModule: "campusLife",
  },
  {
    href: "/admin/cms/achievements",
    label: "Achievements",
    icon: Trophy,
    group: "content",
    allowedRoles: CMS_ROLES,
    requiredModule: "achievements",
  },
  {
    href: "/admin/cms/disclosure",
    label: "Disclosure",
    icon: FileCheck,
    group: "content",
    allowedRoles: CMS_ROLES,
    requiredModule: "mandatoryDisclosure",
  },
  {
    href: "/admin/cms/tc",
    label: "TC Records",
    icon: Award,
    group: "content",
    allowedRoles: CMS_ROLES,
    requiredModule: "tcVerification",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    icon: Settings,
    group: "system",
    allowedRoles: ADMIN_ONLY,
  },
];

const GROUP_LABELS: Record<NavItem["group"], string> = {
  workspace: "Workspace",
  content: "Website Content",
  system: "System",
};

export default function AdminSidebar({
  schoolName = "School Admin",
  schoolType,
  userEmail,
  role,
  enabledModules,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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
      if (enabledModules && enabledModules[item.requiredModule] === false) {
        return false;
      }
    }

    return true;
  });

  const groups: NavItem["group"][] = ["workspace", "content", "system"];
  const isDark = mounted && resolvedTheme === "dark";

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between px-3 py-4">
      <div className="space-y-5">
        {/* School Identity */}
        <div className="flex items-start justify-between gap-2 px-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-sidebar-foreground">
              {schoolName}
            </p>
            {userEmail && (
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {userEmail}
              </p>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Light mode" : "Dark mode"}
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="shrink-0 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </Button>
        </div>

        {/* Grouped Navigation */}
        <nav aria-label="Admin Navigation" className="space-y-4">
          {groups.map((group) => {
            const items = visibleNavItems.filter((i) => i.group === group);
            if (items.length === 0) return null;

            return (
              <div key={group} className="space-y-1">
                <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {GROUP_LABELS[group]}
                </p>

                <div className="space-y-0.5">
                  {items.map((item) => {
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
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                          active
                            ? "bg-gradient-to-b from-primary-from to-primary-to text-primary-foreground shadow-xs inset-shadow-[0_1px_0_rgba(255,255,255,0.2)]"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        )}
                      >
                        <Icon className="size-3.5 shrink-0" />
                        <span className="truncate">{resolvedLabel}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Footer Sign Out */}
      <div className="border-t border-sidebar-border pt-3">
        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-error transition hover:bg-error-subtle disabled:opacity-50 cursor-pointer"
        >
          <LogOut className="size-3.5 shrink-0" />
          <span>{loggingOut ? "Signing Out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-sidebar-border bg-sidebar px-4 py-2.5 lg:hidden">
        <span className="truncate text-sm font-semibold text-sidebar-foreground">
          {schoolName}
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </Button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-64 overflow-y-auto border-r border-sidebar-border bg-sidebar shadow-xl"
          >
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Rail */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:block lg:w-64 lg:overflow-y-auto lg:border-r lg:border-sidebar-border lg:bg-sidebar">
        {sidebarBody}
      </aside>
    </>
  );
}