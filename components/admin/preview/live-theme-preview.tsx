"use client";

import type { SchoolType, TenantThemeConfig } from "@/lib/theme-tokens";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/admin/shared";

interface LiveThemePreviewProps {
  schoolName: string;
  schoolType: SchoolType;
  tokens: TenantThemeConfig["tokens"];
  hasUnsavedPreview: boolean;
  onReset: () => void;
}

export function LiveThemePreview({
  schoolName,
  schoolType,
  tokens,
  hasUnsavedPreview,
  onReset,
}: LiveThemePreviewProps) {
  return (
    <Card className="border-border bg-surface shadow-none lg:sticky lg:top-6 lg:col-span-7">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Live Preview
            </span>
            {hasUnsavedPreview && (
              <StatusBadge variant="pending" label="Unsaved" />
            )}
          </div>

          {hasUnsavedPreview && (
            <Button type="button" variant="ghost" size="xs" onClick={onReset}>
              Reset
            </Button>
          )}
        </div>

        {/* Isolated Light-Canvas Public School Mockup */}
        <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-[#ffffff] text-[#0f172a] shadow-xs">
          <div className="flex items-center gap-1.5 border-b border-[#e2e8f0] bg-[#f1f5f9] px-3 py-2">
            <span className="size-2.5 rounded-full bg-[#cbd5e1]" />
            <span className="size-2.5 rounded-full bg-[#cbd5e1]" />
            <span className="size-2.5 rounded-full bg-[#cbd5e1]" />
            <span className="ml-2 truncate text-[11px] text-[#64748b]">
              Changes apply publicly after you click Save Theme
            </span>
          </div>

          <div
            style={{
              backgroundColor: tokens.primary,
              color: tokens.primary_foreground,
            }}
            className="flex items-center justify-between px-4 py-1.5 text-[11px]"
          >
            <span>+91 98765 43210</span>
            {schoolType === "k12" && <span>TC Verification • Disclosure</span>}
          </div>

          <div className="flex items-center justify-between gap-3 border-b border-[#e2e8f0] bg-[#ffffff] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                style={{
                  backgroundColor: tokens.primary,
                  color: tokens.primary_foreground,
                  borderRadius: tokens.radius,
                }}
                className="flex size-8 shrink-0 items-center justify-center text-sm font-bold"
              >
                {schoolName.charAt(0) || "S"}
              </div>
              <span
                style={{
                  color: tokens.primary,
                  fontFamily: `${tokens.font_heading}, serif`,
                }}
                className="truncate text-sm font-bold"
              >
                {schoolName}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-3 text-xs text-[#475569]">
              <span className="hidden sm:inline">Home</span>
              <span className="hidden sm:inline">Notices</span>
              <span
                style={{
                  backgroundColor: tokens.primary,
                  color: tokens.primary_foreground,
                  borderRadius: tokens.radius,
                }}
                className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
              >
                Admissions
              </span>
            </div>
          </div>

          <div
            style={{
              backgroundColor: tokens.accent,
              color: tokens.accent_foreground,
            }}
            className="px-4 py-1.5 text-center text-[11px] font-semibold"
          >
            Admissions Open for New Session — Limited Seats Available
          </div>

          <div className="space-y-4 bg-[#f8fafc] p-5">
            <div className="space-y-2">
              <span
                style={{ color: tokens.accent }}
                className="text-[10px] font-bold uppercase tracking-[0.2em]"
              >
                Welcome to
              </span>
              <h3
                style={{
                  color: tokens.primary,
                  fontFamily: `${tokens.font_heading}, serif`,
                }}
                className="text-xl font-bold leading-snug"
              >
                {schoolName}
              </h3>
              <p className="text-xs text-[#475569]">
                Nurturing curiosity, discipline, and academic excellence in a
                supportive campus environment.
              </p>
              <div className="flex flex-wrap gap-2 pt-1.5">
                <span
                  style={{
                    backgroundColor: tokens.primary,
                    color: tokens.primary_foreground,
                    borderRadius: tokens.radius,
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold"
                >
                  Apply for Admission
                </span>
                <span
                  style={{
                    borderColor: tokens.primary,
                    color: tokens.primary,
                    borderRadius: tokens.radius,
                  }}
                  className="border bg-[#ffffff] px-3.5 py-1.5 text-xs font-semibold"
                >
                  Explore Campus
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div>
                <span
                  style={{ color: tokens.accent }}
                  className="text-[10px] font-bold uppercase tracking-[0.2em]"
                >
                  Latest Updates
                </span>
                <h4
                  style={{
                    color: tokens.primary,
                    fontFamily: `${tokens.font_heading}, serif`,
                  }}
                  className="text-sm font-bold"
                >
                  Notice Board
                </h4>
              </div>

              <div
                style={{ borderRadius: tokens.radius }}
                className="flex items-center justify-between gap-2 border border-[#e2e8f0] bg-[#ffffff] p-3"
              >
                <div className="min-w-0">
                  <span
                    style={{
                      backgroundColor: tokens.accent,
                      color: tokens.accent_foreground,
                      borderRadius: tokens.radius,
                    }}
                    className="inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  >
                    Admissions
                  </span>
                  <p className="mt-1 truncate text-xs font-medium text-[#0f172a]">
                    Admission Interaction Schedule Published
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-[#64748b]">
                  03 Dec 2026
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}