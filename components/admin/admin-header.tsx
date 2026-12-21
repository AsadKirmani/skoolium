"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { cn } from "cn";
import type { UserRole } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import Image from "next/image";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export interface AdminHeaderProps {
  schoolName?: string;
  schoolLogoUrl?: string | null;
  userEmail?: string;
  role?: UserRole;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

export default function AdminHeader({
  schoolName = "School Admin",
  schoolLogoUrl,
  userEmail,
  mobileOpen,
  onToggleMobile,
}: AdminHeaderProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  const mounted = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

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

  const isDark = mounted && resolvedTheme === "dark";
  const schoolInitial = (schoolName.trim()[0] || "S").toUpperCase();
  const userInitial = (userEmail?.[0] || schoolInitial).toUpperCase();
  const showLogo = Boolean(schoolLogoUrl) && !logoFailed;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 bg-sidebar px-3 lg:px-4">
      {/* Left: Mobile Drawer Trigger + School Brand */}
      <div className="flex min-w-0 items-center gap-2.5 lg:w-60">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
          onClick={onToggleMobile}
          className="shrink-0 rounded-full lg:hidden"
        >
          {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
        </Button>

        <Link
          href="/admin"
          className="flex min-w-0 items-center gap-2.5 rounded-full px-1.5 py-1 transition hover:opacity-85"
        >
          {showLogo ? (
            <Image
              src={schoolLogoUrl!}
              alt={schoolName}
              onError={() => setLogoFailed(true)}
              className="size-12 shrink-0 rounded-xl border border-border bg-background object-contain p-1"
              width={48}
              height={48}
            />
          ) : (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-primary-from to-primary-to text-xs font-bold text-primary-foreground shadow-xs">
              {schoolInitial}
            </span>
          )}
          <span className="truncate text-sm font-semibold tracking-tight text-sidebar-foreground">
            {schoolName}
          </span>
        </Link>
      </div>

      {/* Right: Segmented Theme Switcher, User Pill, Sign Out */}
      <div className="flex shrink-0 items-center gap-2">
        {/* Segmented Light / Dark Pill */}
        <div
          role="group"
          aria-label="Theme mode"
          className="flex items-center rounded-full border border-sidebar-border bg-muted/60 p-0.5"
        >
          <button
            type="button"
            aria-label="Switch to light mode"
            onClick={() => setTheme("light")}
            className={cn(
              "flex size-7 items-center justify-center rounded-full transition cursor-pointer",
              !isDark
                ? "bg-foreground text-background shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Sun className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Switch to dark mode"
            onClick={() => setTheme("dark")}
            className={cn(
              "flex size-7 items-center justify-center rounded-full transition cursor-pointer",
              isDark
                ? "bg-foreground text-background shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Moon className="size-3.5" />
          </button>
        </div>

        <div
          className="hidden h-5 w-px bg-sidebar-border sm:block"
          aria-hidden="true"
        />

        {/* User Profile Pill */}
        {userEmail && (
          <div className="hidden items-center gap-2 rounded-full border border-sidebar-border bg-muted/40 py-1 pr-3 pl-1 sm:flex">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-[11px] font-semibold text-sidebar-accent-foreground">
              {userInitial}
            </span>
            <span className="max-w-[170px] truncate text-xs font-medium text-sidebar-foreground">
              {userEmail}
            </span>
          </div>
        )}

        {/* Sign Out */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={loggingOut}
          onClick={handleLogout}
          className="gap-1.5 rounded-full px-3 text-xs font-medium text-error hover:bg-error-subtle hover:text-error"
        >
          <LogOut className="size-3.5 shrink-0" />
          <span className="hidden md:inline">
            {loggingOut ? "Signing Out..." : "Sign Out"}
          </span>
          <span className="sr-only md:hidden">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}