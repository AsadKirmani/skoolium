"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { InstitutionContent } from "@/types/school";

type ContentSectionKey = "preschool" | "k12" | "college";

export function useInstitutionContentSave<K extends ContentSectionKey>(
  sectionKey: K,
  successMessage: string,
) {
  const [saving, setSaving] = useState(false);

  async function saveSection(
    sectionData: NonNullable<InstitutionContent[K]>,
  ): Promise<boolean> {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/institution-content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [sectionKey]: sectionData }),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(json?.error || "Failed to save changes");
      }

      toast.success(successMessage);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { saving, saveSection };
}