"use client";

import { useEffect, useMemo, useState } from "react";
import { ClipboardList, Download, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AdminPage,
  DatePicker,
  EmptyState,
  TableSkeleton,
} from "@/components/admin/shared";
import {
  ENQUIRY_SOURCES,
  getIstYmd,
  getStageLabel,
  type EnquiryItem,
} from "./types";

export function EnquiryRegisterManager() {
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/enquiries?limit=200", {
          credentials: "same-origin",
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load enquiry register");
        }
        if (active) {
          setEnquiries((data?.enquiries as EnquiryItem[]) ?? []);
        }
      } catch (err) {
        if (active) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Failed to load enquiry register",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (source !== "all" && item.source !== source) return false;

      const createdYmd = getIstYmd(item.createdAt);
      if (fromDate && createdYmd < fromDate) return false;
      if (toDate && createdYmd > toDate) return false;

      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.parentName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.classApplyingFor.toLowerCase().includes(q)
      );
    });
  }, [enquiries, query, source, fromDate, toDate]);

  const classBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of filtered) {
      const key = item.classApplyingFor || "Unspecified";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [filtered]);

  const sourceBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of filtered) {
      const key = item.source || "other";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count);
  }, [filtered]);

  async function handleExportCsv() {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (source !== "all") params.set("source", source);
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
      if (query.trim()) params.set("q", query.trim());

      const qs = params.toString();
      const url = qs
        ? `/api/admin/enquiries/export?${qs}`
        : "/api/admin/enquiries/export";

      const res = await fetch(url, { credentials: "same-origin" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Failed to export enquiry register");
      }

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `enquiry-register-${getIstYmd(new Date())}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);

      toast.success("Enquiry register downloaded");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to export enquiry register",
      );
    } finally {
      setExporting(false);
    }
  }

  const hasFilters = Boolean(
    query.trim() || source !== "all" || fromDate || toDate,
  );

  return (
    <AdminPage
      title="Enquiry Register"
      description="Class-wise admission summary and printable CSV register for school office records."
      count={!loading ? filtered.length : undefined}
      actions={
        <Button
          type="button"
          disabled={loading || exporting || filtered.length === 0}
          onClick={() => void handleExportCsv()}
          className="gap-2"
        >
          {exporting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Download className="size-3.5" />
          )}
          <span>Download CSV</span>
        </Button>
      }
    >
      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student, parent, class..."
            className="pl-9"
          />
        </div>

        <Select
          value={source}
          onValueChange={(v) => {
            if (v) setSource(v);
          }}
          items={ENQUIRY_SOURCES}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Filter by source" />
          </SelectTrigger>
          <SelectContent>
            {ENQUIRY_SOURCES.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DatePicker
          id="register-from"
          value={fromDate}
          onChange={setFromDate}
          placeholder="From date"
          allowClear
        />

        <DatePicker
          id="register-to"
          value={toDate}
          onChange={setToDate}
          placeholder="To date"
          allowClear
        />
      </div>

      {hasFilters && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery("");
              setSource("all");
              setFromDate("");
              setToDate("");
            }}
          >
            Reset Filters
          </Button>
        </div>
      )}

      {/* Breakdown Cards */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="min-w-0 border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-sm font-semibold text-foreground">
                Class-wise Enquiries
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Top requested classes in current register view
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-4">
              {classBreakdown.map((row) => (
                <div
                  key={row.name}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="min-w-0 truncate font-medium text-foreground">
                    {row.name}
                  </span>
                  <span className="shrink-0 font-semibold text-muted-foreground tabular-nums">
                    {row.count}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="min-w-0 border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-sm font-semibold text-foreground">
                Enquiry Sources
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                How parents reached the school admission desk
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-4">
              {sourceBreakdown.map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="min-w-0 truncate capitalize font-medium text-foreground">
                    {row.key.replace(/_/g, " ")}
                  </span>
                  <span className="shrink-0 font-semibold text-muted-foreground tabular-nums">
                    {row.count}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Register Preview */}
      {loading ? (
        <TableSkeleton rows={6} columns={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList />}
          title="No matching enquiries in register"
          description="Adjust the date range, source filter, or search text to view records."
        />
      ) : (
        <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
          {/* Mobile Card List */}
          <div className="divide-y divide-border md:hidden">
            {filtered.map((item) => (
              <div key={item.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-foreground">
                      {item.studentName}
                    </p>
                    <p className="break-words text-xs text-muted-foreground">
                      {item.parentName} • {item.phone}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                    {getIstYmd(item.createdAt)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="secondary"
                    className="rounded-full text-[10px] font-medium"
                  >
                    {item.classApplyingFor}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="rounded-full text-[10px] font-medium"
                  >
                    {getStageLabel(item)}
                  </Badge>
                  <span className="text-[11px] capitalize text-muted-foreground">
                    {item.source.replace(/_/g, " ")}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <Table>
              <TableHeader className="bg-surface-muted/70">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Date
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Student &amp; Parent
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Class
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Stage
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Source
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow
                    key={item.id}
                    className="border-border hover:bg-surface-muted/40"
                  >
                    <TableCell className="py-3 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                      {getIstYmd(item.createdAt)}
                    </TableCell>
                    <TableCell className="py-3">
                      <p className="font-medium text-foreground">
                        {item.studentName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.parentName} • {item.phone}
                      </p>
                    </TableCell>
                    <TableCell className="py-3 text-xs whitespace-nowrap font-medium text-foreground">
                      {item.classApplyingFor}
                    </TableCell>
                    <TableCell className="py-3">
                      <Badge
                        variant="outline"
                        className="rounded-full text-[11px] font-medium"
                      >
                        {getStageLabel(item)}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 text-xs capitalize whitespace-nowrap text-muted-foreground">
                      {item.source.replace(/_/g, " ")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
