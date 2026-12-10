"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "cn";

interface KpiCardProps {
  label: string;
  value: string | number;
  subtext: string;
  href?: string;
  tone?: "default" | "warning" | "error" | "success";
}

const TONE_STYLES: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  default: "border-border bg-surface hover:border-border-strong",
  warning: "border-warning-border bg-warning-subtle/50 hover:border-warning/60",
  error: "border-error-border bg-error-subtle/50 hover:border-error/60",
  success: "border-success-border bg-success-subtle/50 hover:border-success/60",
};

const VALUE_STYLES: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  default: "text-foreground",
  warning: "text-warning",
  error: "text-error",
  success: "text-success",
};

export function KpiCard({
  label,
  value,
  subtext,
  href,
  tone = "default",
}: KpiCardProps) {
  const inner = (
    <div
      className={cn(
        "group flex h-full flex-col justify-between gap-3 rounded-xl border p-4 transition",
        TONE_STYLES[tone],
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        {href && (
          <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground transition group-hover:text-primary" />
        )}
      </div>

      <div>
        <p
          className={cn(
            "text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl",
            VALUE_STYLES[tone],
          )}
        >
          {value}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{subtext}</p>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
        {inner}
      </Link>
    );
  }

  return inner;
}