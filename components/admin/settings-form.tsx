"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiSave, FiCheck, FiExternalLink } from "react-icons/fi";
import AppearanceTab from "@/components/admin/appearance-tab";
import { Input, Textarea, Checkbox } from "@/components/ui/form-controls";
import {
  getReadableForeground,
  type SchoolType,
  type TenantThemeConfig,
} from "@/lib/theme-tokens";
import {
  INSTITUTION_CAPABILITIES,
  isModuleAllowedForType,
  sanitizeEnabledModules,
} from "@/lib/institution-capabilities";
import type { EnabledModules, SchoolTimings } from "@/types/school";
import { Button } from "../ui/button";
import { Tabs } from "../ui/tabs";

interface SchoolSettings {
  name: string;
  slug: string;
  customDomain?: string | null;
  schoolType: SchoolType;
  phone: string;
  email: string;
  whatsapp: string;
  address: string;
  mapEmbedUrl: string;
  announcementText: string;
  timings: SchoolTimings;
  themeConfig: TenantThemeConfig;
  enabledModules: EnabledModules;
}

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";
const PROTOCOL = ROOT_DOMAIN.startsWith("localhost") ? "http" : "https";

const DEFAULT_THEME: TenantThemeConfig = {
  school_type: "k12",
  preset_id: "classic_navy",
  tokens: {
    primary: "#112b4f",
    primary_foreground: "#FFFFFF",
    accent: "#92400e",
    accent_foreground: "#FFFFFF",
    radius: "0.375rem",
    font_heading: "Merriweather",
  },
};

function isSafeGoogleMapPreviewUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return false;
    if (
      parsed.hostname === "www.google.com" &&
      parsed.pathname.startsWith("/maps/embed")
    ) {
      return true;
    }
    if (
      parsed.hostname === "maps.google.com" &&
      parsed.pathname.startsWith("/maps")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function buildLiveSiteUrl(
  customDomain: string | null | undefined,
  slug: string,
): string {
  if (customDomain) {
    const cleanHost = customDomain
      .replace(/^https?:\/\//i, "")
      .split("/")[0]
      .trim();
    if (cleanHost) return `https://${cleanHost}`;
  }
  return `${PROTOCOL}://${ROOT_DOMAIN}/${encodeURIComponent(slug)}`;
}

function normalizeTheme(
  raw: unknown,
  lockedType: SchoolType = "k12",
): TenantThemeConfig {
  const defaultRadius = lockedType === "preschool" ? "1rem" : "0.375rem";

  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (obj.tokens && typeof obj.tokens === "object") {
      const tok = obj.tokens as Record<string, unknown>;
      const primary = typeof tok.primary === "string" ? tok.primary : "#112b4f";
      const accent = typeof tok.accent === "string" ? tok.accent : "#92400e";

      return {
        school_type: lockedType,
        preset_id: typeof obj.preset_id === "string" ? obj.preset_id : "custom",
        tokens: {
          primary,
          primary_foreground:
            typeof tok.primary_foreground === "string"
              ? tok.primary_foreground
              : getReadableForeground(primary),
          accent,
          accent_foreground:
            typeof tok.accent_foreground === "string"
              ? tok.accent_foreground
              : getReadableForeground(accent),
          radius: typeof tok.radius === "string" ? tok.radius : defaultRadius,
          font_heading:
            typeof tok.font_heading === "string"
              ? tok.font_heading
              : "Merriweather",
        },
      };
    }

    if (typeof obj.primary === "string") {
      const primary = obj.primary;
      const accent = typeof obj.accent === "string" ? obj.accent : "#92400e";
      return {
        school_type: lockedType,
        preset_id: "custom",
        tokens: {
          primary,
          primary_foreground: getReadableForeground(primary),
          accent,
          accent_foreground: getReadableForeground(accent),
          radius: defaultRadius,
          font_heading:
            typeof obj.fontHeading === "string"
              ? obj.fontHeading
              : "Merriweather",
        },
      };
    }
  }

  return {
    ...DEFAULT_THEME,
    school_type: lockedType,
    tokens: {
      ...DEFAULT_THEME.tokens,
      radius: defaultRadius,
    },
  };
}

const OPTIONAL_MODULES_LIST: {
  key: "achievements" | "mandatoryDisclosure" | "tcVerification";
  title: string;
  subtitle: string;
}[] = [
  {
    key: "achievements",
    title: "Toppers & Achievements",
    subtitle: "Show student toppers and award highlights on your website",
  },
  {
    key: "mandatoryDisclosure",
    title: "Mandatory Public Disclosure",
    subtitle: "Publish CBSE Appendix IX compliance info and statutory documents",
  },
  {
    key: "tcVerification",
    title: "TC Verification",
    subtitle:
      "Allow parents and schools to verify Transfer Certificates online",
  },
];

export default function SettingsForm() {
  const router = useRouter();
  const [data, setData] = useState<SchoolSettings | null>(null);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState<"details" | "look">("details");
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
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
  }

  if (loadError) {
    return (
      <div
        role="alert"
        style={{ borderRadius: "var(--radius, 0.375rem)" }}
        className="text-xs text-red-700 bg-red-50 border border-red-200 px-4 py-3 max-w-3xl"
      >
        {loadError}
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Loading settings...</p>;
  }

  const optionalModules = OPTIONAL_MODULES_LIST.filter((sec) =>
    isModuleAllowedForType(data.schoolType, sec.key),
  );
  const liveSiteUrl = buildLiveSiteUrl(data.customDomain, data.slug);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-6xl">
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "details", label: "School Info & Sections" },
          { id: "look", label: "Colors & Style" },
        ]}
      />

      {error && (
        <div
          role="alert"
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="text-xs text-red-700 bg-red-50 border border-red-200 px-4 py-3"
        >
          {error}
        </div>
      )}

      {tab === "details" ? (
        <div className="space-y-5 max-w-3xl">
          {/* Contact & Address */}
          <section
            style={{ borderRadius: "var(--radius, 0.375rem)" }}
            className="bg-white border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-sm font-bold text-slate-900">
              Contact &amp; Address
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  required
                  label="School Name"
                  value={data.name}
                  onChange={(e) =>
                    setData((prev) =>
                      prev ? { ...prev, name: e.target.value } : prev,
                    )
                  }
                />
              </div>

              <Input
                label="Phone Number"
                value={data.phone}
                onChange={(e) =>
                  setData((prev) =>
                    prev ? { ...prev, phone: e.target.value } : prev,
                  )
                }
                placeholder="+91 98765 43210"
              />

              <Input
                label="WhatsApp Number"
                value={data.whatsapp}
                onChange={(e) =>
                  setData((prev) =>
                    prev ? { ...prev, whatsapp: e.target.value } : prev,
                  )
                }
                placeholder="919876543210"
              />

              <div className="sm:col-span-2">
                <Input
                  type="email"
                  label="Email Address"
                  value={data.email}
                  onChange={(e) =>
                    setData((prev) =>
                      prev ? { ...prev, email: e.target.value } : prev,
                    )
                  }
                  placeholder="office@school.edu.in"
                />
              </div>

              <div className="sm:col-span-2">
                <Textarea
                  rows={2}
                  label="School Address"
                  value={data.address}
                  onChange={(e) =>
                    setData((prev) =>
                      prev ? { ...prev, address: e.target.value } : prev,
                    )
                  }
                  placeholder="Area, City, State"
                />
              </div>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <Input
                label="Google Map Location (Contact Page & Footer)"
                value={data.mapEmbedUrl}
                onChange={(e) =>
                  setData((prev) =>
                    prev ? { ...prev, mapEmbedUrl: e.target.value } : prev,
                  )
                }
                placeholder="Paste Google Maps Share Link or Embed Code (<iframe>)"
              />
              <p className="text-[11px] text-slate-500">
                Open your school on Google Maps → click <strong>Share</strong> →
                copy the <strong>Share link</strong> or{" "}
                <strong>Embed a map</strong> HTML and paste it here.
              </p>

              {isSafeGoogleMapPreviewUrl(data.mapEmbedUrl) && (
                <div className="h-44 rounded-lg overflow-hidden border border-slate-200">
                  <iframe
                    src={data.mapEmbedUrl}
                    title="Map Preview"
                    className="w-full h-full border-0"
                    loading="lazy"
                    sandbox="allow-scripts allow-same-origin"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Timings & Announcement Bar */}
          <section
            style={{ borderRadius: "var(--radius, 0.375rem)" }}
            className="bg-white border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-sm font-bold text-slate-900">
              Timings &amp; Announcement Bar
            </h2>

            <div className="space-y-1">
              <Input
                label="Announcement Bar"
                value={data.announcementText}
                onChange={(e) =>
                  setData((prev) =>
                    prev
                      ? { ...prev, announcementText: e.target.value }
                      : prev,
                  )
                }
                placeholder="Admissions Open for New Session"
              />
              <p className="text-[11px] text-slate-500">
                Leave blank to hide the announcement bar on your public website.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <Input
                label="Summer Timing"
                value={data.timings.summer ?? ""}
                onChange={(e) =>
                  setData((prev) =>
                    prev
                      ? {
                          ...prev,
                          timings: { ...prev.timings, summer: e.target.value },
                        }
                      : prev,
                  )
                }
                placeholder="7:30 AM – 1:30 PM"
              />

              <Input
                label="Winter Timing"
                value={data.timings.winter ?? ""}
                onChange={(e) =>
                  setData((prev) =>
                    prev
                      ? {
                          ...prev,
                          timings: { ...prev.timings, winter: e.target.value },
                        }
                      : prev,
                  )
                }
                placeholder="8:30 AM – 2:30 PM"
              />

              <Input
                label="Office Timing"
                value={data.timings.office ?? ""}
                onChange={(e) =>
                  setData((prev) =>
                    prev
                      ? {
                          ...prev,
                          timings: { ...prev.timings, office: e.target.value },
                        }
                      : prev,
                  )
                }
                placeholder="9:00 AM – 4:00 PM"
              />
            </div>
          </section>

          {/* Optional Modules Only */}
          <section
            style={{ borderRadius: "var(--radius, 0.375rem)" }}
            className="bg-white border border-slate-200 p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Optional Modules
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Disabled modules are hidden from your public website and
                  sidebar.
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">
                {INSTITUTION_CAPABILITIES[data.schoolType].label}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {optionalModules.map((sec) => {
                const isEnabled = Boolean(data.enabledModules[sec.key]);
                return (
                  <div
                    key={sec.key}
                    style={{ borderRadius: "var(--radius, 0.375rem)" }}
                    className={`p-3 border transition space-y-2 ${
                      isEnabled
                        ? "border-slate-300 bg-white"
                        : "border-slate-200 bg-slate-50/80"
                    }`}
                  >
                    <div className="flex items-center justify-end">
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          isEnabled
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-200/70 text-slate-600"
                        }`}
                      >
                        {isEnabled ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <Checkbox
                      checked={isEnabled}
                      onChange={(checked) =>
                        setData((prev) =>
                          prev
                            ? {
                                ...prev,
                                enabledModules: {
                                  ...prev.enabledModules,
                                  [sec.key]: checked,
                                },
                              }
                            : prev,
                        )
                      }
                      label={sec.title}
                      description={sec.subtitle}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <AppearanceTab
          schoolType={data.schoolType}
          value={data.themeConfig}
          schoolName={data.name}
          onChange={(nextTheme) =>
            setData((prev) =>
              prev ? { ...prev, themeConfig: nextTheme } : prev,
            )
          }
        />
      )}

      {/* Save & Live Preview */}
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <Button
          type="submit"
          loading={saving}
          leftIcon={saved ? <FiCheck /> : <FiSave />}
        >
          {saving ? "Saving..." : saved ? "Saved" : "Save Settings"}
        </Button>

        <a
          href={liveSiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <span>View School Website</span>
          <FiExternalLink />
        </a>
      </div>
    </form>
  );
}