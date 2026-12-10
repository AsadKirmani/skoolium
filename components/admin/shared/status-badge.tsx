import { cn } from "cn";

export type StatusVariant =
  | "published"
  | "draft"
  | "verified"
  | "pending"
  | "error"
  | "info";

interface StatusBadgeProps {
  variant: StatusVariant;
  label?: string;
  dot?: boolean;
  className?: string;
}

const VARIANT_STYLES: Record<
  StatusVariant,
  { container: string; dot: string; defaultLabel: string }
> = {
  published: {
    container: "border-success-border bg-success-subtle text-success",
    dot: "bg-success",
    defaultLabel: "Published",
  },
  verified: {
    container: "border-success-border bg-success-subtle text-success",
    dot: "bg-success",
    defaultLabel: "Verified",
  },
  draft: {
    container: "border-border-strong bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
    defaultLabel: "Draft",
  },
  pending: {
    container: "border-warning-border bg-warning-subtle text-warning",
    dot: "bg-warning",
    defaultLabel: "Pending",
  },
  error: {
    container: "border-error-border bg-error-subtle text-error",
    dot: "bg-error",
    defaultLabel: "Error",
  },
  info: {
    container: "border-info-border bg-info-subtle text-info",
    dot: "bg-info",
    defaultLabel: "Info",
  },
};

export function StatusBadge({
  variant,
  label,
  dot = true,
  className,
}: StatusBadgeProps) {
  const style = VARIANT_STYLES[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-tight whitespace-nowrap",
        style.container,
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", style.dot)} />}
      {label ?? style.defaultLabel}
    </span>
  );
}