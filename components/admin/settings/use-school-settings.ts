"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType, TenantThemeConfig } from "@/lib/theme-tokens";
import type { SchoolTimings } from "@/types/school";
import { normalizeTheme } from "./settings-helpers";
import type { OptionalModuleKey, SchoolSettings } from "./types";

export function useSchoolSettings() {
  const router = useRouter();
  const [data, setData] = useState<SchoolSettings | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/admin/settings", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(body?.error || "Unable to load school settings.");
        }
        return body;
      })
      .then((res) => {
        if (res?.school) {
          const schoolType: SchoolType = res.school.schoolType ?? "k12";
          setData({
            name: res.school.name ?? "",
            slug: res.school.slug ?? "",
            customDomain: res.school.customDomain ?? null,
            schoolType,
            phone: res.school.phone ?? "",
            email: res.school.email ?? "",
            whatsapp: res.school.whatsapp ?? "",
            address: res.school.address ?? "",
            mapEmbedUrl: res.school.mapEmbedUrl ?? "",
            announcementText: res.school.announcementText ?? "",
            timings: {
              summer: res.school.timings?.summer ?? "",
              winter: res.school.timings?.winter ?? "",
              office: res.school.timings?.office ?? "",
            },
            themeConfig: normalizeTheme(res.school.themeConfig, schoolType),
            enabledModules: sanitizeEnabledModules(
              schoolType,
              res.school.enabledModules,
            ),
          });
        }
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setLoadError(
          err instanceof Error ? err.message : "Failed to load settings.",
        );
      });

    return () => controller.abort();
  }, []);

  const updateField = useCallback(
    <K extends keyof SchoolSettings>(key: K, value: SchoolSettings[K]) => {
      setData((prev) => (prev ? { ...prev, [key]: value } : prev));
    },
    [],
  );

  const updateTiming = useCallback(
    (key: keyof SchoolTimings, value: string) => {
      setData((prev) =>
        prev
          ? { ...prev, timings: { ...prev.timings, [key]: value } }
          : prev,
      );
    },
    [],
  );

  const toggleModule = useCallback(
    (key: OptionalModuleKey, checked: boolean) => {
      setData((prev) =>
        prev
          ? {
              ...prev,
              enabledModules: { ...prev.enabledModules, [key]: checked },
            }
          : prev,
      );
    },
    [],
  );

  const updateTheme = useCallback((nextTheme: TenantThemeConfig) => {
    setData((prev) => (prev ? { ...prev, themeConfig: nextTheme } : prev));
  }, []);

  const saveSettings = useCallback(async () => {
    if (!data || saving) return;

    setSaving(true);
    setSaved(false);
    setError("");

    const payload = {
      name: data.name,
      phone: data.phone,
      email: data.email,
      whatsapp: data.whatsapp,
      address: data.address,
      mapEmbedUrl: data.mapEmbedUrl,
      announcementText: data.announcementText,
      timings: {
        summer: data.timings.summer ?? "",
        winter: data.timings.winter ?? "",
        office: data.timings.office ?? "",
      },
      themeConfig: data.themeConfig,
      enabledModules: sanitizeEnabledModules(
        data.schoolType,
        data.enabledModules,
      ),
    };

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      const result = await res.json().catch(() => null);

      if (!res.ok) {
        setError(result?.error || "Could not save changes.");
        return;
      }

      if (result?.school) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                name: result.school.name ?? prev.name,
                announcementText: result.school.announcementText ?? "",
                themeConfig: normalizeTheme(
                  result.school.themeConfig,
                  prev.schoolType,
                ),
                mapEmbedUrl: result.school.mapEmbedUrl ?? "",
                enabledModules: sanitizeEnabledModules(
                  prev.schoolType,
                  result.school.enabledModules ?? prev.enabledModules,
                ),
              }
            : prev,
        );
      }

      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("Network error while saving settings. Please try again.");
    } finally {
      setSaving(false);
    }
  }, [data, saving, router]);

  return {
    data,
    loadError,
    saving,
    saved,
    error,
    updateField,
    updateTiming,
    toggleModule,
    updateTheme,
    saveSettings,
  };
}