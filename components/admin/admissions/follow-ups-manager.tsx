"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  Loader2,
  MessageSquarePlus,
  Phone,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AdminPage,
  DatePicker,
  EmptyState,
  FormField,
  StatusBadge,
  TableSkeleton,
} from "@/components/admin/shared";
import {
  FOLLOW_UP_ACTIONS,
  formatIstDateTime,
  getIstYmd,
  getStageLabel,
  type EnquiryItem,
  type FollowUpBucket,
} from "./types";

function isValidIsoDate(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(new Date(value).getTime());
}

export function FollowUpsManager() {
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [bucket, setBucket] = useState<FollowUpBucket>("all");
  const [query, setQuery] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("10:00");

  // Quick log sheet state
  const [activeEnquiry, setActiveEnquiry] = useState<EnquiryItem | null>(null);
  const [action, setAction] = useState("call");
  const [remark, setRemark] = useState("");
  const [savingLog, setSavingLog] = useState(false);

  const loadFollowUps = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/enquiries?limit=100", {
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load follow-up queue");
      }
      const rawList = data?.enquiries ?? data?.leads ?? data?.items ?? [];
      setEnquiries(Array.isArray(rawList) ? (rawList as EnquiryItem[]) : []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load follow-up queue",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFollowUps();
  }, [loadFollowUps]);

  const todayYmd = getIstYmd(new Date());

  const scheduled = useMemo(() => {
    return enquiries
      .filter((e) => isValidIsoDate(e.nextFollowUpAt))
      .sort(
        (a, b) =>
          new Date(a.nextFollowUpAt!).getTime() -
          new Date(b.nextFollowUpAt!).getTime(),
      );
  }, [enquiries]);

  const counts = useMemo(() => {
    let overdue = 0;
    let today = 0;
    let upcoming = 0;

    for (const item of scheduled) {
      const ymd = getIstYmd(item.nextFollowUpAt!);
      if (ymd < todayYmd) overdue += 1;
      else if (ymd === todayYmd) today += 1;
      else upcoming += 1;
    }

    return { overdue, today, upcoming, all: scheduled.length };
  }, [scheduled, todayYmd]);

  const visibleList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scheduled.filter((item) => {
      const ymd = getIstYmd(item.nextFollowUpAt!);
      if (bucket === "overdue" && !(ymd < todayYmd)) return false;
      if (bucket === "today" && ymd !== todayYmd) return false;
      if (bucket === "upcoming" && !(ymd > todayYmd)) return false;

      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.parentName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.classApplyingFor.toLowerCase().includes(q)
      );
    });
  }, [scheduled, bucket, query, todayYmd]);

  function openLogSheet(item: EnquiryItem) {
    setActiveEnquiry(item);
    setAction("call");
    setRemark("");
    setFollowUpDate("");
    setFollowUpTime("10:00");
  }

  async function handleSaveLog(e: React.FormEvent) {
    e.preventDefault();
    if (!activeEnquiry) return;

    setSavingLog(true);
    try {
      const payload: Record<string, unknown> = {
        action,
        remark: remark.trim(),
      };
      if (followUpDate) {
        const time = followUpTime || "10:00";
        payload.nextFollowUpAt = new Date(
          `${followUpDate}T${time}:00+05:30`,
        ).toISOString();
      }

      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(activeEnquiry.id)}/logs`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save follow-up note");
      }

      toast.success("Follow-up updated");
      setActiveEnquiry(null);
      await loadFollowUps();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save follow-up note",
      );
    } finally {
      setSavingLog(false);
    }
  }

  return (
    <AdminPage
      title="Parent Follow-ups"
      description="Daily callback schedule for admission enquiries, grouped by IST date."
      count={!loading ? counts.all : undefined}
    >
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full min-w-0 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student, parent, phone..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { value: "all", label: `All (${counts.all})` },
              { value: "overdue", label: `Overdue (${counts.overdue})` },
              { value: "today", label: `Due Today (${counts.today})` },
              { value: "upcoming", label: `Upcoming (${counts.upcoming})` },
            ] as const
          ).map((tab) => (
            <Button
              key={tab.value}
              type="button"
              size="sm"
              className="flex-1 sm:flex-initial"
              variant={bucket === tab.value ? "default" : "outline"}
              onClick={() => setBucket(tab.value)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Queue List */}
      {loading ? (
        <TableSkeleton rows={5} columns={4} />
      ) : visibleList.length === 0 ? (
        <EmptyState
          icon={<CalendarClock />}
          title="No follow-ups in this queue"
          description={
            bucket === "overdue"
              ? "All overdue parent callbacks are cleared."
              : "Schedule a next follow-up date on an enquiry or switch tabs."
          }
          action={
            bucket !== "all" || query ? (
              <Button
                variant="outline"
                onClick={() => {
                  setBucket("all");
                  setQuery("");
                }}
              >
                Show All Scheduled
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
          <div className="divide-y divide-border">
            {visibleList.map((item) => {
              const ymd = getIstYmd(item.nextFollowUpAt!);
              const isOverdue = ymd < todayYmd;
              const isToday = ymd === todayYmd;
              const dialPhone = item.phone.replace(/[^0-9+]/g, "");
              const cleanPhone = item.phone.replace(/\D/g, "").slice(-10);

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 transition hover:bg-surface-muted/40 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <p className="break-words text-sm font-semibold text-foreground">
                        {item.studentName}
                      </p>
                      <Badge
                        variant="secondary"
                        className="max-w-full truncate rounded-full text-[10px] font-medium"
                      >
                        {item.classApplyingFor}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="max-w-full truncate rounded-full text-[10px] font-medium"
                      >
                        {getStageLabel(item)}
                      </Badge>
                      {isOverdue && (
                        <StatusBadge variant="error" label="Overdue" />
                      )}
                      {isToday && (
                        <StatusBadge variant="pending" label="Due Today" />
                      )}
                    </div>

                    <p className="break-words text-xs text-muted-foreground">
                      {item.parentName} • {item.phone} •{" "}
                      <span className="font-medium text-foreground tabular-nums">
                        {formatIstDateTime(item.nextFollowUpAt!)}
                      </span>
                    </p>
                  </div>

                  <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
                    {dialPhone && (
                      <a
                        href={`tel:${dialPhone}`}
                        className={`${buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })} flex-1 gap-1.5 sm:flex-initial`}
                      >
                        <Phone className="size-3.5" />
                        <span>Call</span>
                      </a>
                    )}

                    {cleanPhone.length === 10 && (
                      <a
                        href={`https://wa.me/91${cleanPhone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 flex-1 items-center justify-center rounded-md border border-success-border bg-success-subtle px-2.5 text-xs font-semibold text-success transition hover:brightness-95 sm:flex-initial"
                      >
                        WhatsApp
                      </a>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      className="flex-1 gap-1.5 sm:flex-initial"
                      onClick={() => openLogSheet(item)}
                    >
                      <MessageSquarePlus className="size-3.5" />
                      <span>Log Call</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Follow-up Log Sheet */}
      <Sheet
        open={Boolean(activeEnquiry)}
        onOpenChange={(open) => {
          if (!open && !savingLog) setActiveEnquiry(null);
        }}
      >
        <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle>Log Parent Follow-up</SheetTitle>
            <SheetDescription>
              {activeEnquiry
                ? `${activeEnquiry.studentName} (${activeEnquiry.parentName} · ${activeEnquiry.phone})`
                : ""}
            </SheetDescription>
          </SheetHeader>

          <form
            id="followup-log-form"
            onSubmit={handleSaveLog}
            className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
          >
            <FormField label="Contact Mode" htmlFor="followup-action" required>
              <Select
                value={action}
                onValueChange={(v) => {
                  if (v) setAction(v);
                }}
                items={FOLLOW_UP_ACTIONS}
              >
                <SelectTrigger id="followup-action" className="w-full">
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent>
                  {FOLLOW_UP_ACTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Parent Remark" htmlFor="followup-remark" required>
              <textarea
                id="followup-remark"
                required
                rows={4}
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="e.g. Parent will visit campus on Saturday morning with report card."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </FormField>

            <FormField
              label="Next Follow-up"
              htmlFor="followup-next-date"
              hint="Optional — pick a date and time for the next parent callback"
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <DatePicker
                  id="followup-next-date"
                  value={followUpDate}
                  onChange={setFollowUpDate}
                  placeholder="Pick callback date"
                  allowClear
                  fromYear={new Date().getFullYear()}
                  toYear={new Date().getFullYear() + 2}
                />
                <Input
                  id="followup-next-time"
                  type="time"
                  disabled={!followUpDate}
                  value={followUpTime}
                  onChange={(e) => setFollowUpTime(e.target.value)}
                />
              </div>
            </FormField>
          </form>

          <SheetFooter className="border-t border-border bg-surface-muted/50 px-4 py-3">
            <Button
              type="button"
              variant="outline"
              disabled={savingLog}
              onClick={() => setActiveEnquiry(null)}
            >
              Cancel
            </Button>
            <Button type="submit" form="followup-log-form" disabled={savingLog}>
              {savingLog && <Loader2 className="size-3.5 animate-spin" />}
              Save Follow-up
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </AdminPage>
  );
}