"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  Compass,
  FileCheck,
  FileText,
  Globe,
  GraduationCap,
  Home,
  Images,
  Inbox,
  Info,
  Kanban,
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
import { hasPermission, type Permission } from "@/lib/permissions";

export interface AdminSidebarProps {
  schoolName?: string;
  schoolType?: SchoolType;
  role?: UserRole;
  enabledModules?: Partial<EnabledModules>;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

type NavGroup = "desk" | "admissions" | "website" | "office";
type DropdownGroup = "admissions" | "website";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: NavGroup;
  exact?: boolean;
  requiredPermission?: Permission;
  requiredModule?: SchoolModuleKey;
}

interface SidebarLabels {
  desk: string;
  sections: string;
  admissions: string;
  website: string;
  office: string;
}

const DEFAULT_SIDEBAR_LABELS: SidebarLabels = {
  desk: "School Desk",
  sections: "Campus & Admissions",
  admissions: "Admissions Desk",
  website: "School Website",
  office: "School Office",
};

const SCHOOL_SIDEBAR_LABELS: Record<string, SidebarLabels> = {
  k12: DEFAULT_SIDEBAR_LABELS,
  school: DEFAULT_SIDEBAR_LABELS,
  preschool: {
    desk: "Centre Desk",
    sections: "Campus & Admissions",
    admissions: "Admissions Desk",
    website: "Preschool Website",
    office: "Centre Office",
  },
  coaching: {
    desk: "Institute Desk",
    sections: "Admissions & Website",
    admissions: "Counselling Desk",
    website: "Institute Website",
    office: "Institute Office",
  },
  college: {
    desk: "Campus Desk",
    sections: "Admissions & Portal",
    admissions: "Admissions Cell",
    website: "College Portal",
    office: "Administration",
  },
};

const NAV_ITEMS: NavItem[] = [
  // --- School Desk ---
  {
    href: "/admin",
    label: "Daily Overview",
    icon: Home,
    group: "desk",
    exact: true,
  },

  // --- Admissions Desk ---
  {
    href: "/admin/admissions",
    label: "Admission Enquiries",
    icon: Inbox,
    group: "admissions",
    exact: true,
    requiredModule: "admissionCrm",
    requiredPermission: "crm.enquiries.view_all",
  },
  {
    href: "/admin/follow-ups",
    label: "Parent Follow-ups",
    icon: CalendarClock,
    group: "admissions",
    requiredModule: "admissionCrm",
    requiredPermission: "crm.enquiries.view_all",
  },
  {
    href: "/admin/admission-stages",
    label: "Admission Stages",
    icon: Kanban,
    group: "admissions",
    requiredModule: "admissionCrm",
    requiredPermission: "crm.stages.manage",
  },
  {
    href: "/admin/enquiry-register",
    label: "Enquiry Register",
    icon: ClipboardList,
    group: "admissions",
    requiredModule: "admissionCrm",
    requiredPermission: "crm.enquiries.export",
  },

  // --- School Website ---
  {
    href: "/admin/about",
    label: "About School",
    icon: Info,
    group: "website",
    requiredPermission: "cms.content.write",
  },
  {
    href: "/admin/notices",
    label: "Notice Board",
    icon: FileText,
    group: "website",
    requiredPermission: "cms.content.write",
  },
  {
    href: "/admin/gallery",
    label: "Photo Gallery",
    icon: Images,
    group: "website",
    requiredPermission: "cms.content.write",
  },
  {
    href: "/admin/programs",
    label: "Classes & Fees",
    icon: BookOpen,
    group: "website",
    requiredModule: "programs",
    requiredPermission: "cms.content.write",
  },
  {
    href: "/admin/faculty",
    label: "Teachers & Faculty",
    icon: UserCheck,
    group: "website",
    requiredModule: "faculty",
    requiredPermission: "cms.content.write",
  },
  {
    href: "/admin/campus-life",
    label: "Campus & Facilities",
    icon: Compass,
    group: "website",
    requiredModule: "campusLife",
    requiredPermission: "cms.content.write",
  },
  {
    href: "/admin/achievements",
    label: "Results & Honours",
    icon: Trophy,
    group: "website",
    requiredModule: "achievements",
    requiredPermission: "cms.content.write",
  },
  {
    href: "/admin/disclosure",
    label: "Mandatory Disclosure",
    icon: FileCheck,
    group: "website",
    requiredModule: "mandatoryDisclosure",
    requiredPermission: "cms.content.write",
  },
  {
    href: "/admin/tc",
    label: "Transfer Certificates",
    icon: Award,
    group: "website",
    requiredModule: "tcVerification",
    requiredPermission: "cms.content.write",
  },

  // --- School Office ---
  {
    href: "/admin/staff",
    label: "Staff Access",
    icon: Users,
    group: "office",
    requiredPermission: "school.users.manage",
  },
  {
    href: "/admin/settings",
    label: "School Settings",
    icon: Settings,
    group: "office",
    requiredPermission: "school.profile.edit",
  },
];

const DROPDOWN_ICONS: Record<
  DropdownGroup,
  React.ComponentType<{ className?: string }>
> = {
  admissions: GraduationCap,
  website: Globe,
};

function matchesPath(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function getActiveDropdownGroup(pathname: string): DropdownGroup | null {
  const match = NAV_ITEMS.find(
    (item) =>
      (item.group === "admissions" || item.group === "website") &&
      matchesPath(pathname, item),
  );
  return match ? (match.group as DropdownGroup) : null;
}

export default function AdminSidebar({
  schoolType,
  role,
  enabledModules,
  mobileOpen,
  onMobileClose,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const isMultiDomainAdmin = role === "school_admin" || role === "super_admin";
  const labels =
    SCHOOL_SIDEBAR_LABELS[schoolType ?? ""] ?? DEFAULT_SIDEBAR_LABELS;

  const [openGroups, setOpenGroups] = useState<Record<DropdownGroup, boolean>>(
    () => {
      const active = getActiveDropdownGroup(pathname);
      return {
        admissions: active === "admissions" || pathname === "/admin",
        website: active === "website",
      };
    },
  );

  useEffect(() => {
    const active = getActiveDropdownGroup(pathname);
    if (!active) return;
    setOpenGroups((prev) => (prev[active] ? prev : { ...prev, [active]: true }));
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onMobileClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onMobileClose]);

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (
      item.requiredPermission &&
      (!role || !hasPermission(role, item.requiredPermission))
    ) {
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

  function resolveLabel(item: NavItem) {
    if (
      schoolType &&
      (item.requiredModule === "programs" ||
        item.requiredModule === "faculty" ||
        item.requiredModule === "campusLife")
    ) {
      return MODULE_LABELS[schoolType][item.requiredModule];
    }
    return item.label;
  }

  function renderLink(item: NavItem, nested = false) {
    const Icon = item.icon;
    const active = matchesPath(pathname, item);

    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        onClick={onMobileClose}
        className={cn(
          "flex items-center gap-2.5 rounded-full text-xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          nested ? "px-3 py-2" : "px-3.5 py-2.5",
          active
            ? "bg-gradient-to-b from-primary-from to-primary-to text-primary-foreground shadow-sm inset-shadow-[0_1px_0_rgba(255,255,255,0.22)]"
            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        )}
      >
        <Icon className="size-4 shrink-0" />
        <span className="truncate">{resolveLabel(item)}</span>
      </Link>
    );
  }

  function renderCollapsibleSection(group: DropdownGroup, items: NavItem[]) {
    if (items.length === 0) return null;

    const GroupIcon = DROPDOWN_ICONS[group];
    const isOpen = openGroups[group];
    const hasActiveChild = items.some((item) => matchesPath(pathname, item));
    const sectionLabel = labels[group];

    return (
      <div key={group} className="space-y-1">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() =>
            setOpenGroups((prev) => ({ ...prev, [group]: !prev[group] }))
          }
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-full px-3.5 py-2.5 text-xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            hasActiveChild && !isOpen
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <GroupIcon className="size-4 shrink-0" />
            <span className="truncate">{sectionLabel}</span>
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        </button>

        {isOpen && (
          <div className="ml-4 space-y-1 border-l border-sidebar-border/70 pl-2.5">
            {items.map((item) => renderLink(item, true))}
          </div>
        )}
      </div>
    );
  }

  const deskItems = visibleNavItems.filter((i) => i.group === "desk");
  const admissionsItems = visibleNavItems.filter(
    (i) => i.group === "admissions",
  );
  const websiteItems = visibleNavItems.filter((i) => i.group === "website");
  const officeItems = visibleNavItems.filter((i) => i.group === "office");

  const sidebarBody = (
    <div className="flex h-full flex-col px-3 pt-1 pb-4">
      <nav
        aria-label="Admin Navigation"
        className="flex-1 space-y-5 overflow-y-auto pr-0.5"
      >
        {deskItems.length > 0 && (
          <div className="space-y-1.5">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {labels.desk}
            </p>
            <div className="space-y-1">
              {deskItems.map((item) => renderLink(item))}
            </div>
          </div>
        )}

        {isMultiDomainAdmin ? (
          (admissionsItems.length > 0 || websiteItems.length > 0) && (
            <div className="space-y-1.5">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {labels.sections}
              </p>
              <div className="space-y-1">
                {renderCollapsibleSection("admissions", admissionsItems)}
                {renderCollapsibleSection("website", websiteItems)}
              </div>
            </div>
          )
        ) : (
          <>
            {admissionsItems.length > 0 && (
              <div className="space-y-1.5">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {labels.admissions}
                </p>
                <div className="space-y-1">
                  {admissionsItems.map((item) => renderLink(item))}
                </div>
              </div>
            )}

            {websiteItems.length > 0 && (
              <div className="space-y-1.5">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {labels.website}
                </p>
                <div className="space-y-1">
                  {websiteItems.map((item) => renderLink(item))}
                </div>
              </div>
            )}
          </>
        )}

        {officeItems.length > 0 && (
          <div className="space-y-1.5">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {labels.office}
            </p>
            <div className="space-y-1">
              {officeItems.map((item) => renderLink(item))}
            </div>
          </div>
        )}
      </nav>
    </div>
  );

  return (
    <>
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

      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:bg-sidebar">
        {sidebarBody}
      </aside>
    </>
  );
}