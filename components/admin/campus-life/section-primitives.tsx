import { ExternalLink } from "lucide-react";

export function DetailItem({
  label,
  value,
  multiline = false,
}: {
  label: string;
  value?: string | number | null;
  multiline?: boolean;
}) {
  const hasValue =
    value !== undefined && value !== null && String(value).trim() !== "";

  return (
    <div className="space-y-1">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd
        className={
          hasValue
            ? multiline
              ? "whitespace-pre-wrap text-sm leading-relaxed text-foreground"
              : "text-sm font-medium text-foreground"
            : "text-sm text-muted-foreground/60"
        }
      >
        {hasValue ? value : "Not set"}
      </dd>
    </div>
  );
}

export function DocLinkItem({
  label,
  url,
}: {
  label: string;
  url?: string | null;
}) {
  const clean = url?.trim();

  return (
    <div className="space-y-1">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className="text-sm">
        {clean ? (
          <a
            href={clean}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            <span>View PDF</span>
            <ExternalLink className="size-3.5" />
          </a>
        ) : (
          <span className="text-muted-foreground/60">Not uploaded</span>
        )}
      </dd>
    </div>
  );
}

export function EmptySectionHint({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted/40 px-4 py-6 text-center text-xs text-muted-foreground">
      {text}
    </p>
  );
}