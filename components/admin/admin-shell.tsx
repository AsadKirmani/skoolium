"use client";

import React, { useState } from "react";
import type { UserRole } from "@/lib/auth";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { AdminThemeProvider } from "@/components/admin/admin-theme-provider";
import AdminHeader from "@/components/admin/admin-header";
import AdminSidebar from "@/components/admin/admin-sidebar";

export interface AdminShellProps {
  schoolName?: string;
  schoolType?: SchoolType;
  schoolLogoUrl?: string | null,
  userEmail?: string;
  role?: UserRole;
  enabledModules?: Partial<EnabledModules>;
  children: React.ReactNode;
}

export default function AdminShell({
  schoolName,
  schoolType,
  schoolLogoUrl,
  userEmail,
  role,
  enabledModules,
  children,
}: AdminShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <AdminThemeProvider>
      <div className="admin-theme flex min-h-screen flex-col bg-sidebar text-foreground antialiased lg:h-screen lg:overflow-hidden">
        {/* Full-width Top Header */}
        <AdminHeader
          schoolName={schoolName}
          userEmail={userEmail}
          schoolLogoUrl={schoolLogoUrl}
          role={role}
          mobileOpen={mobileOpen}
          onToggleMobile={() => setMobileOpen((prev) => !prev)}
        />

        {/* Sidebar + Inset Rounded Main Canvas */}
        <div className="flex flex-1 lg:min-h-0">
          <AdminSidebar
            schoolName={schoolName}
            schoolType={schoolType}
            role={role}
            enabledModules={enabledModules}
            mobileOpen={mobileOpen}
            onMobileClose={() => setMobileOpen(false)}
          />

          <main className="relative mx-2 mb-2 min-w-0 flex-1 rounded-2xl border border-border/60 bg-background lg:mr-3 lg:mb-3 lg:ml-0 lg:min-h-0 lg:overflow-y-auto lg:rounded-[28px]">
            {children}
          </main>
        </div>
      </div>
    </AdminThemeProvider>
  );
}
