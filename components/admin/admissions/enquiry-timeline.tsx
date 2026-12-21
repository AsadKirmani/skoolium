"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { FormDatePicker, FormTextarea } from "@/components/admin/shared";

interface EnquiryLogItem {
  id: string;
  action: string;
  remark: string | null;
  nextFollowUpAt?: string | null;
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

const enquiryLogSchema = z.object({
  action: z.enum(["call", "whatsapp", "visit", "note"]),
  remark: z
    .string()
    .trim()
    .min(2, "Enter a brief follow-up summary (at least 2 characters)")
    .max(1000, "Follow-up summary is too long"),
  nextFollowUpDate: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val),
      "Pick a valid follow-up date",
    ),
});

type EnquiryLogFormValues = z.infer<typeof enquiryLogSchema>;

const INITIAL_LOG_FORM: EnquiryLogFormValues = {
  action: "call",
  remark: "",
  nextFollowUpDate: "",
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

function formatDateOnlyIst(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function EnquiryTimeline({
  enquiryId,
  refreshKey = 0,
  onActivityLogged,
}: {
  enquiryId: string;
  refreshKey?: number;
  onActivityLogged?: () => void;
}) {
  const [logs, setLogs] = useState<EnquiryLogItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const requestSeqRef = useRef(0);

  const [prevEnquiryId, setPrevEnquiryId] = useState(enquiryId);
  if (prevEnquiryId !== enquiryId) {
    setPrevEnquiryId(enquiryId);
    setLoading(true);
    setLoadingMore(false);
    setNextCursor(null);
    setHasMore(false);
  }

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<EnquiryLogFormValues>({
    resolver: zodResolver(enquiryLogSchema),
    mode: "onTouched",
    defaultValues: INITIAL_LOG_FORM,
  });

  useEffect(() => {
    reset(INITIAL_LOG_FORM);
  }, [enquiryId, reset]);

  useEffect(() => {
    const controller = new AbortController();
    const seq = ++requestSeqRef.current;

    fetch(`/api/admin/enquiries/${encodeURIComponent(enquiryId)}/logs`, {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || "Failed to load activity");
        if (seq !== requestSeqRef.current) return;

        setLogs((data?.logs as EnquiryLogItem[]) ?? []);
        setNextCursor((data?.nextCursor as string | null) ?? null);
        setHasMore(Boolean(data?.hasMore));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (seq !== requestSeqRef.current) return;
        toast.error(
          err instanceof Error ? err.message : "Failed to load activity",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted && seq === requestSeqRef.current) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [enquiryId, refreshKey]);

  const handleLoadMore = useCallback(async () => {
    if (!nextCursor || loading || loadingMore) return;

    const seq = ++requestSeqRef.current;
    setLoadingMore(true);

    try {
      const url = `/api/admin/enquiries/${encodeURIComponent(enquiryId)}/logs?cursor=${encodeURIComponent(nextCursor)}`;
      const res = await fetch(url, { credentials: "same-origin" });
      const data = await res.json().catch(() => null);
      if (seq !== requestSeqRef.current) return;
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load older logs");
      }

      const incoming = (data?.logs as EnquiryLogItem[]) ?? [];
      setLogs((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const uniqueIncoming = incoming.filter((item) => !seen.has(item.id));
        return [...prev, ...uniqueIncoming];
      });
      setNextCursor((data?.nextCursor as string | null) ?? null);
      setHasMore(Boolean(data?.hasMore));
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      toast.error(
        err instanceof Error ? err.message : "Failed to load older logs",
      );
    } finally {
      if (seq === requestSeqRef.current) {
        setLoadingMore(false);
      }
    }
  }, [enquiryId, loading, loadingMore, nextCursor]);

  async function onSubmit(values: EnquiryLogFormValues) {
    try {
      const payload: Record<string, unknown> = {
        action: values.action,
        remark: values.remark,
      };

      if (values.nextFollowUpDate) {
        payload.nextFollowUpAt = `${values.nextFollowUpDate}T09:00:00+05:30`;
      }

      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}/logs`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Failed to log activity");

      if (data?.log) {
        setLogs((prev) => {
          if (prev.some((item) => item.id === data.log.id)) return prev;
          return [data.log, ...prev];
        });
      }

      reset({
        action: values.action,
        remark: "",
        nextFollowUpDate: "",
      });
      onActivityLogged?.();
      toast.success("Activity logged");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save activity",
      );
    }
  }

  return (
    <div className="space-y-5">
      {/* Quick-add follow-up log */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-3 rounded-xl border border-border bg-surface-muted/50 p-3.5"
      >
        <Controller
          control={control}
          name="action"
          render={({ field }) => (
            <div className="flex flex-wrap gap-1.5">
              {(["call", "whatsapp", "visit", "note"] as const).map((type) => (
                <Button
                  key={type}
                  type="button"
                  size="xs"
                  disabled={isSubmitting}
                  variant={field.value === type ? "default" : "outline"}
                  onClick={() => field.onChange(type)}
                >
                  {ACTION_META[type].label}
                </Button>
              ))}
            </div>
          )}
        />

        <FormTextarea
          control={control}
          name="remark"
          label="Follow-up Summary"
          rows={2}
          required
          disabled={isSubmitting}
          placeholder="Add follow-up summary (e.g. Parent asked for fee structure, will visit Saturday)..."
          className="bg-surface text-xs"
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <FormDatePicker
            control={control}
            name="nextFollowUpDate"
            label="Next Follow-up (Optional)"
            placeholder="Schedule callback"
            allowClear
            fromYear={new Date().getFullYear()}
            toYear={new Date().getFullYear() + 2}
            disabled={isSubmitting}
            fieldClassName="flex-1"
          />

          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
            {isSubmitting ? "Saving..." : "Log Activity"}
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
          No activity recorded for this enquiry yet.
        </p>
      ) : (
        <div className="space-y-4">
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

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <span>By {item.actorName || "System"}</span>
                      {item.nextFollowUpAt && (
                        <span className="font-medium text-primary tabular-nums">
                          Next callback:{" "}
                          {formatDateOnlyIst(item.nextFollowUpAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {hasMore && (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingMore}
                onClick={() => void handleLoadMore()}
                className="gap-2"
              >
                {loadingMore && <Loader2 className="size-3.5 animate-spin" />}
                <span>
                  {loadingMore ? "Loading older logs..." : "Load Older Logs"}
                </span>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
