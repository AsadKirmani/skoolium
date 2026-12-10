"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EMPTY_ABOUT_FORM, type AboutFormState } from "./types";

export function useAbout() {
  const [form, setForm] = useState<AboutFormState>(EMPTY_ABOUT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAbout() {
      try {
        const res = await fetch("/api/admin/about", {
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);

        if (!res.ok) {
          throw new Error(data?.error || "Unable to load About content");
        }

        const about = data?.about ?? {};
        setForm({
          history: about.history ?? "",
          vision: about.vision ?? "",
          mission: about.mission ?? "",
          principalName: about.principalName ?? "",
          principalTitle: about.principalTitle ?? "Principal",
          principalPhotoUrl: about.principalPhotoUrl ?? "",
          principalMessage: about.principalMessage ?? "",
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        toast.error(
          err instanceof Error ? err.message : "Unable to load About content",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadAbout();
    return () => controller.abort();
  }, []);

  async function saveAbout(): Promise<boolean> {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/about", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ about: form }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Failed to save About settings");
      }

      toast.success("About Us settings saved");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save About settings",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    form,
    setForm,
    loading,
    saving,
    saveAbout,
  };
}