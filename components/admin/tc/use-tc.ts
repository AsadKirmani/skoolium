"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { TcFormValues, TcRecord, TcStatusFilter } from "./types";

interface UseTcFilters {
  query?: string;
  statusFilter?: TcStatusFilter;
}

export function useTcRecords(filters?: UseTcFilters) {
  const query = filters?.query ?? "";
  const statusFilter = filters?.statusFilter ?? "all";

  const [records, setRecords] = useState<TcRecord[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [openingFileId, setOpeningFileId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const requestSeqRef = useRef(0);
  const isInitialMountRef = useRef(true);

  const buildUrl = useCallback(
    (cursor?: string | null) => {
      const params = new URLSearchParams();
      if (cursor) params.set("cursor", cursor);
      if (statusFilter !== "all") params.set("status", statusFilter);
      const trimmedQ = query.trim();
      if (trimmedQ) params.set("q", trimmedQ);

      const qs = params.toString();
      return qs ? `/api/admin/tc?${qs}` : "/api/admin/tc";
    },
    [query, statusFilter],
  );

  const loadRecords = useCallback(
    async (signal?: AbortSignal) => {
      const seq = ++requestSeqRef.current;
      try {
        const res = await fetch(buildUrl(), {
          credentials: "same-origin",
          signal,
        });
        const data = await res.json().catch(() => null);
        if (seq !== requestSeqRef.current) return;
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load TC records");
        }
        setRecords((data?.records as TcRecord[]) ?? []);
        setNextCursor((data?.nextCursor as string | null) ?? null);
        setHasMore(Boolean(data?.hasMore));
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (seq !== requestSeqRef.current) return;
        toast.error(
          err instanceof Error ? err.message : "Failed to load TC records",
        );
      } finally {
        if (!signal?.aborted && seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [buildUrl],
  );

  useEffect(() => {
    const controller = new AbortController();
    const delayMs = isInitialMountRef.current ? 0 : 250;
    isInitialMountRef.current = false;

    const timer = window.setTimeout(() => {
      void loadRecords(controller.signal);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadRecords]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loading || loadingMore) return;

    const seq = ++requestSeqRef.current;
    setLoadingMore(true);
    try {
      const res = await fetch(buildUrl(nextCursor), {
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (seq !== requestSeqRef.current) return;
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load more TC records");
      }

      const incoming = (data?.records as TcRecord[]) ?? [];
      setRecords((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const uniqueIncoming = incoming.filter((item) => !seen.has(item.id));
        return [...prev, ...uniqueIncoming];
      });
      setNextCursor((data?.nextCursor as string | null) ?? null);
      setHasMore(Boolean(data?.hasMore));
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      toast.error(
        err instanceof Error ? err.message : "Failed to load more TC records",
      );
    } finally {
      if (seq === requestSeqRef.current) {
        setLoadingMore(false);
      }
    }
  }, [buildUrl, loading, loadingMore, nextCursor]);

  async function createRecord(values: TcFormValues): Promise<boolean> {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/tc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          tcNumber: values.tcNumber.trim(),
          admissionNo: values.admissionNo.trim(),
          studentName: values.studentName.trim(),
          fatherName: values.fatherName.trim(),
          classLastStudied: values.classLastStudied.trim(),
          issueDate: values.issueDate,
          fileUrl: values.fileUrl.trim() || null,
          isVerified: values.isVerified,
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Failed to save TC record");
      }

      toast.success("Transfer Certificate record added");
      await loadRecords();
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save TC record",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function toggleVerified(record: TcRecord, nextVerified: boolean) {
    setTogglingId(record.id);
    setRecords((prev) =>
      prev.map((item) =>
        item.id === record.id ? { ...item, isVerified: nextVerified } : item,
      ),
    );

    try {
      const res = await fetch("/api/admin/tc", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id: record.id, isVerified: nextVerified }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update verification status");
      }
      toast.success(
        nextVerified
          ? "Certificate marked as verified"
          : "Certificate marked as unverified",
      );
    } catch (err) {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? { ...item, isVerified: record.isVerified }
            : item,
        ),
      );
      toast.error(
        err instanceof Error ? err.message : "Failed to update status",
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function openTcPdf(tcId: string) {
    setOpeningFileId(tcId);
    try {
      const res = await fetch(`/api/admin/tc/${encodeURIComponent(tcId)}/file`, {
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || "Could not open TC document");
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not open TC document",
      );
    } finally {
      setOpeningFileId(null);
    }
  }

  async function deleteRecord(id: string): Promise<boolean> {
    setDeletingId(id);
    try {
      const res = await fetch("/api/admin/tc", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete TC record");
      }
      setRecords((prev) => prev.filter((item) => item.id !== id));
      toast.success("TC record deleted");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete TC record",
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  }

  return {
    records,
    hasMore,
    loading,
    loadingMore,
    saving,
    togglingId,
    openingFileId,
    deletingId,
    loadMore,
    createRecord,
    toggleVerified,
    openTcPdf,
    deleteRecord,
  };
}