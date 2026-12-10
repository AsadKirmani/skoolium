"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { TcFormValues, TcRecord } from "./types";

export function useTcRecords() {
  const [records, setRecords] = useState<TcRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [openingFileId, setOpeningFileId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadRecords = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/admin/tc", { signal });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load TC records");
      }
      setRecords(data?.records ?? []);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error(
        err instanceof Error ? err.message : "Failed to load TC records",
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadRecords(controller.signal);
    return () => controller.abort();
  }, [loadRecords]);

  async function createRecord(values: TcFormValues): Promise<boolean> {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/tc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
    loading,
    saving,
    togglingId,
    openingFileId,
    deletingId,
    createRecord,
    toggleVerified,
    openTcPdf,
    deleteRecord,
  };
}