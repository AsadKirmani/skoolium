"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType, TenantThemeConfig } from "@/lib/theme-tokens";
import { normalizeTheme } from "./settings-helpers";
import type { OptionalModuleKey, SchoolSettings } from "./types";

export function useSchoolSettings() {
  const router = useRouter();
  const [data, setData] = useState<SchoolSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingModule, setTogglingModule] =
    useState<OptionalModuleKey | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/admin/settings", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(body?.error || "Unable to load school settings");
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
            logoUrl: res.school.logoUrl ?? "",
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
        toast.error(
          err instanceof Error ? err.message : "Failed to load settings",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const persistSettings = useCallback(
    async (
      nextData: SchoolSettings,
      successMessage = "Settings saved",
    ): Promise<boolean> => {
      setSaving(true);
      const payload = {
        name: nextData.name,
        phone: nextData.phone,
        email: nextData.email,
        whatsapp: nextData.whatsapp,
        address: nextData.address,
        logoUrl: nextData.logoUrl.trim() || null,
        mapEmbedUrl: nextData.mapEmbedUrl,
        announcementText: nextData.announcementText,
        timings: {
          summer: nextData.timings.summer ?? "",
          winter: nextData.timings.winter ?? "",
          office: nextData.timings.office ?? "",
        },
        themeConfig: nextData.themeConfig,
        enabledModules: sanitizeEnabledModules(
          nextData.schoolType,
          nextData.enabledModules,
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
          toast.error(result?.error || "Could not save changes");
          return false;
        }

        const merged: SchoolSettings = result?.school
          ? {
              ...nextData,
              name: result.school.name ?? nextData.name,
              announcementText: result.school.announcementText ?? "",
              logoUrl: result.school.logoUrl ?? nextData.logoUrl,
              themeConfig: normalizeTheme(
                result.school.themeConfig,
                nextData.schoolType,
              ),
              mapEmbedUrl: result.school.mapEmbedUrl ?? "",
              enabledModules: sanitizeEnabledModules(
                nextData.schoolType,
                result.school.enabledModules ?? nextData.enabledModules,
              ),
            }
          : nextData;

        setData(merged);
        toast.success(successMessage);
        router.refresh();
        return true;
      } catch {
        toast.error("Network error while saving settings");
        return false;
      } finally {
        setSaving(false);
      }
    },
    [router],
  );

  const toggleModule = useCallback(
    async (key: OptionalModuleKey, checked: boolean) => {
      if (!data || togglingModule) return;
      const previous = data;
      const nextData: SchoolSettings = {
        ...data,
        enabledModules: { ...data.enabledModules, [key]: checked },
      };

      setData(nextData);
      setTogglingModule(key);
      const ok = await persistSettings(
        nextData,
        checked ? "Module enabled" : "Module disabled",
      );
      if (!ok) setData(previous);
      setTogglingModule(null);
    },
    [data, togglingModule, persistSettings],
  );

  const updateTheme = useCallback((nextTheme: TenantThemeConfig) => {
    setData((prev) => (prev ? { ...prev, themeConfig: nextTheme } : prev));
  }, []);

  return {
    data,
    loading,
    saving,
    togglingModule,
    persistSettings,
    toggleModule,
    updateTheme,
  };
}