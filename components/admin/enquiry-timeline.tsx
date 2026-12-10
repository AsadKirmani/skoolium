"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Calendar,
  FileText,
  Loader2,
  MessageSquare,
  Phone,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

interface EnquiryLogItem {
  id: string;
  action: string;
  remark: string | null;
  createdAt: string;
  actorName: string | null;
}

type LogAction = "call" | "whatsapp" | "visit" | "note";

const ACTION_META: Record<
  LogAction,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  call: { label: "Phone Call", icon: Phone },
  whatsapp: { label: "WhatsApp", icon: MessageSquare },
  visit: { label: "Campus Visit", icon: Calendar },
  note: { label: "Note", icon: FileText },
};

function formatDateTimeIst(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function EnquiryTimeline({
  enquiryId,
  refreshKey = 0,
}: {
  enquiryId: string;
  refreshKey?: number;
}) {
  const [logs, setLogs] = useState<EnquiryLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<LogAction>("call");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetch(`/api/admin/enquiries/${encodeURIComponent(enquiryId)}/logs`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || "Failed to load activity");
        setLogs(data?.logs ?? []);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        toast.error(
          err instanceof Error ? err.message : "Failed to load activity",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [enquiryId, refreshKey]);

  async function handleAddLog(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setSaving(true);

    try {
      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}/logs`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, remark: note.trim() }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Failed to log activity");

      if (data?.log) {
        setLogs((prev) => [data.log, ...prev]);
      }
      setNote("");
      toast.success("Activity logged");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save activity",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Quick-add follow-up log */}
      <form
        onSubmit={handleAddLog}
        className="space-y-3 rounded-xl border border-border bg-surface-muted/50 p-3.5"
      >
        <div className="flex flex-wrap gap-1.5">
          {(["call", "whatsapp", "visit", "note"] as const).map((type) => (
            <Button
              key={type}
              type="button"
              size="xs"
              variant={action === type ? "default" : "outline"}
              onClick={() => setAction(type)}
            >
              {ACTION_META[type].label}
            </Button>
          ))}
        </div>

        <Textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add follow-up summary (e.g. Parent asked for fee structure, will visit Saturday)..."
          required
          className="bg-surface text-xs"
        />

        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={saving || !note.trim()}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {saving ? "Saving..." : "Log Activity"}
          </Button>
        </div>
      </form>

      {/* Activity Timeline */}
      {loading ? (
        <div className="space-y-3 pl-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-lg border border-border bg-surface p-3"
            >
              <div className="flex justify-between">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-4 w-5/6" />
            </div>
          ))}
        </div>
      ) : logs.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted/30 py-6 text-center text-xs text-muted-foreground">
          No activity recorded for this lead yet.
        </p>
      ) : (
        <ol className="relative space-y-3.5 border-l border-border pl-5">
          {logs.map((item) => {
            const known = ACTION_META[item.action as LogAction];
            const Icon = known?.icon ?? Activity;
            const label = known?.label ?? item.action.replace(/_/g, " ");

            return (
              <li key={item.id} className="relative">
                <span className="absolute -left-[29px] top-1 flex size-5 items-center justify-center rounded-full border border-border-strong bg-surface text-primary">
                  <Icon className="size-3" />
                </span>

                <div className="rounded-lg border border-border bg-surface p-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold capitalize text-foreground">
                      {label}
                    </span>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {formatDateTimeIst(item.createdAt)}
                    </span>
                  </div>

                  {item.remark && (
                    <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
                      {item.remark}
                    </p>
                  )}

                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    By {item.actorName || "System"}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}