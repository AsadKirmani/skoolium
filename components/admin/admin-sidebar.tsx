"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BookOpen,
  Compass,
  FileCheck,
  FileText,
  Home,
  Images,
  Info,
  Settings,
  Trophy,
  UserCheck,
  Users,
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

type TenantStaffRole = Exclude<UserRole, "super_admin">;

export interface AdminSidebarProps {
  schoolName?: string;
  schoolType?: SchoolType;
  role?: UserRole;
  enabledModules?: Partial<EnabledModules>;
  mobileOpen: boolean;
  onMobileClose: () => void;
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

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super Admin",
  school_admin: "School Admin",
  cms_manager: "CMS Manager",
  crm_manager: "CRM Manager",
};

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
  workspace: "Menu",
  content: "Website Content",
  system: "System",
};

export default function AdminSidebar({
  schoolName = "School Admin",
  schoolType,
  role,
  enabledModules,
  mobileOpen,
  onMobileClose,
}: AdminSidebarProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onMobileClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onMobileClose]);

  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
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
  const schoolInitial = (schoolName.trim()[0] || "S").toUpperCase();

  const sidebarBody = (
    <div className="flex h-full flex-col px-3 pt-1 pb-4">
      {/* Grouped Pill Navigation */}
      <nav
        aria-label="Admin Navigation"
        className="flex-1 space-y-5 overflow-y-auto pr-0.5"
      >
        {groups.map((group) => {
          const items = visibleNavItems.filter((i) => i.group === group);
          if (items.length === 0) return null;

          return (
            <div key={group} className="space-y-1.5">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {GROUP_LABELS[group]}
              </p>

              <div className="space-y-1">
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
                      onClick={onMobileClose}
                      className={cn(
                        "flex items-center gap-2.5 rounded-full px-3.5 py-2.5 text-xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        active
                          ? "bg-gradient-to-b from-primary-from to-primary-to text-primary-foreground shadow-sm inset-shadow-[0_1px_0_rgba(255,255,255,0.22)]"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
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
  );

  return (
    <>
      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[1px] lg:hidden"
          onClick={onMobileClose}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-64 bg-sidebar pt-4 shadow-xl"
          >
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Desktop Rail */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:bg-sidebar">
        {sidebarBody}
      </aside>
    </>
  );
}
