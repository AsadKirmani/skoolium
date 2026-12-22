"use client";

import { useState } from "react";
import { toast } from "sonner";
import type {
  DisclosureDoc,
  DisclosureDocFormValues,
  DisclosureInfoState,
} from "./types";

function sortDocs(list: DisclosureDoc[]): DisclosureDoc[] {
  return [...list].sort(
    (a, b) => a.displayOrder - b.displayOrder || a.code.localeCompare(b.code),
  );
}

export function useDisclosure(
  initialInfo: DisclosureInfoState,
  initialDocs: DisclosureDoc[],
) {
  const [info, setInfo] = useState<DisclosureInfoState>(initialInfo);
  const [docs, setDocs] = useState<DisclosureDoc[]>(initialDocs);
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingDoc, setSavingDoc] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);

  async function saveInfo(nextInfo: DisclosureInfoState): Promise<boolean> {
    setSavingInfo(true);
    try {
      const res = await fetch("/api/admin/disclosure/info", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextInfo),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save disclosure details");
      }

      setInfo((data?.info as DisclosureInfoState) ?? nextInfo);
      toast.success("Disclosure details updated");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to save disclosure details",
      );
      return false;
    } finally {
      setSavingInfo(false);
    }
  }

  async function addDoc(values: DisclosureDocFormValues): Promise<boolean> {
    if (!values.fileUrl.trim()) {
      toast.error("Please upload a PDF document");
      return false;
    }

    setSavingDoc(true);
    try {
      const res = await fetch("/api/admin/disclosure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: values.code.trim(),
          title: values.title.trim(),
          fileUrl: values.fileUrl.trim(),
          fileSizeLabel: values.fileSizeLabel.trim() || null,
          displayOrder: Math.max(0, Number(values.displayOrder) || 0),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to add document");
      }

      if (data?.doc) {
        setDocs((prev) => sortDocs([...prev, data.doc as DisclosureDoc]));
      }
      toast.success("Document added");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add document",
      );
      return false;
    } finally {
      setSavingDoc(false);
    }
  }

  async function updateDoc(
    id: string,
    values: DisclosureDocFormValues,
  ): Promise<boolean> {
    if (!values.fileUrl.trim()) {
      toast.error("Please upload a PDF document");
      return false;
    }

    setSavingDoc(true);
    try {
      const res = await fetch("/api/admin/disclosure", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          code: values.code.trim(),
          title: values.title.trim(),
          fileUrl: values.fileUrl.trim(),
          fileSizeLabel: values.fileSizeLabel.trim() || null,
          displayOrder: Math.max(0, Number(values.displayOrder) || 0),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update document");
      }

      if (data?.doc) {
        setDocs((prev) =>
          sortDocs(
            prev.map((doc) =>
              doc.id === id ? (data.doc as DisclosureDoc) : doc,
            ),
          ),
        );
      }
      toast.success("Document updated");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update document",
      );
      return false;
    } finally {
      setSavingDoc(false);
    }
  }

  async function deleteDoc(id: string): Promise<boolean> {
    setDeletingDocId(id);
    try {
      const res = await fetch(
        `/api/admin/disclosure?id=${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete document");
      }

      setDocs((prev) => prev.filter((doc) => doc.id !== id));
      toast.success("Document removed");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete document",
      );
      return false;
    } finally {
      setDeletingDocId(null);
    }
  }

  return {
    info,
    docs,
    savingInfo,
    savingDoc,
    deletingDocId,
    saveInfo,
    addDoc,
    updateDoc,
    deleteDoc,
  };
}
