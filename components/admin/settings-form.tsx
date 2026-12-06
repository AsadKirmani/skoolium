"use client";

import { useEffect, useState } from "react";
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
} from "@/lib/institution-capabilities";
import type { EnabledModules, SchoolTimings } from "@/types/school";
import { Button } from "../ui/button";
import { Tabs } from "../ui/tabs";

interface SchoolSettings {
  name: string;
  slug: string;
  schoolType: SchoolType;
  phone: string;
  email: string;
  whatsapp: string;
  address: string;
  mapEmbedUrl: string; // <-- add
  marqueeText: string;
  timings: SchoolTimings;
  themeConfig: TenantThemeConfig;
  enabledModules: EnabledModules;
}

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

function normalizeTheme(
  raw: unknown,
  lockedType: SchoolType = "k12",
): TenantThemeConfig {
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (obj.tokens && typeof obj.tokens === "object") {
      const tok = obj.tokens as Record<string, unknown>;
      const primary = typeof tok.primary === "string" ? tok.primary : "#112b4f";
      const accent = typeof tok.accent === "string" ? tok.accent : "#92400e";
      const schoolType =
        obj.school_type === "preschool" ||
        obj.school_type === "k12" ||
        obj.school_type === "college"
          ? obj.school_type
          : "k12";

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
          radius:
            typeof tok.radius === "string"
              ? tok.radius
              : schoolType === "preschool"
                ? "1rem"
                : "0.375rem",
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
        school_type: "k12",
        preset_id: "custom",
        tokens: {
          primary,
          primary_foreground: getReadableForeground(primary),
          accent,
          accent_foreground: getReadableForeground(accent),
          radius: "0.375rem",
          font_heading:
            typeof obj.fontHeading === "string"
              ? obj.fontHeading
              : "Merriweather",
        },
      };
    }
  }

  return DEFAULT_THEME;
}

const SECTIONS: {
  key: keyof EnabledModules;
  title: string;
  subtitle: string;
}[] = [
  {
    key: "admissionCrm",
    title: "Online Admission Form",
    subtitle: "Let parents submit admission enquiries on your website",
  },
  {
    key: "marquee",
    title: "Top Announcement Strip",
    subtitle: "Show an admission or holiday announcement below the header",
  },
  {
    key: "achievements",
    title: "Toppers & Achievements",
    subtitle: "Show student toppers and award highlights",
  },
  {
    key: "tcVerification",
    title: "TC Verification",
    subtitle:
      "Allow parents and schools to verify Transfer Certificates online",
  },
  {
    key: "mandatoryDisclosure",
    title: "Mandatory Disclosure",
    subtitle: "Publish official board and school documents",
  },
  {
    key: "videoGallery",
    title: "Video Gallery",
    subtitle: "Include school event videos alongside photos",
  },
  {
    key: "programs",
    title: "Classes & Fee Structure",
    subtitle: "Publish class-wise eligibility, subjects, and fee summaries",
  },
  {
    key: "faculty",
    title: "Faculty Directory",
    subtitle: "Showcase teachers, departments, and qualifications",
  },
  {
    key: "campusLife",
    title: "Campus, Transport & Academics",
    subtitle:
      "Show board affiliation, calendar, bus routes, facilities, and clubs",
  },
];

export default function SettingsForm() {
  const [data, setData] = useState<SchoolSettings | null>(null);
  const [tab, setTab] = useState<"details" | "look">("details");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((res) => {
        if (res.school) {
          const schoolType: SchoolType = res.school.schoolType ?? "k12";
          setData({
            name: res.school.name ?? "",
            slug: res.school.slug ?? "",
            schoolType,
            phone: res.school.phone ?? "",
            email: res.school.email ?? "",
            whatsapp: res.school.whatsapp ?? "",
            address: res.school.address ?? "",
            mapEmbedUrl: res.school.mapEmbedUrl ?? "",
            marqueeText: res.school.marqueeText ?? "",
            timings: {
              summer: res.school.timings?.summer ?? "",
              winter: res.school.timings?.winter ?? "",
              office: res.school.timings?.office ?? "",
            },
            themeConfig: normalizeTheme(res.school.themeConfig, schoolType),
            enabledModules: res.school.enabledModules,
          });
        }
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;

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
      marqueeText: data.marqueeText,
      timings: {
        summer: data.timings.summer ?? "",
        winter: data.timings.winter ?? "",
        office: data.timings.office ?? "",
      },
      themeConfig: data.themeConfig,
      enabledModules: data.enabledModules,
    };

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(result.error || "Could not save changes.");
      return;
    }
    if (result.school) {
      setData((prev) =>
        prev
          ? {
              ...prev,
              themeConfig: normalizeTheme(
                result.school.themeConfig,
                prev.schoolType,
              ),
              mapEmbedUrl: result.school.mapEmbedUrl ?? prev.mapEmbedUrl,
              enabledModules:
                result.school.enabledModules ?? prev.enabledModules,
            }
          : prev,
      );
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Loading settings...</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-6xl">
      {/* Sub-navigation Tabs */}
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
                  onChange={(e) => setData({ ...data, name: e.target.value })}
                />
              </div>

              <Input
                label="Phone Number"
                value={data.phone}
                onChange={(e) => setData({ ...data, phone: e.target.value })}
                placeholder="+91 98765 43210"
              />

              <Input
                label="WhatsApp Number"
                value={data.whatsapp}
                onChange={(e) => setData({ ...data, whatsapp: e.target.value })}
                placeholder="919876543210"
              />

              <div className="sm:col-span-2">
                <Input
                  type="email"
                  label="Email Address"
                  value={data.email}
                  onChange={(e) => setData({ ...data, email: e.target.value })}
                  placeholder="office@school.edu.in"
                />
              </div>

              <div className="sm:col-span-2">
                <Textarea
                  rows={2}
                  label="School Address"
                  value={data.address}
                  onChange={(e) =>
                    setData({ ...data, address: e.target.value })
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
                  setData({ ...data, mapEmbedUrl: e.target.value })
                }
                placeholder="Paste Google Maps Share Link or Embed Code (<iframe>)"
              />
              <p className="text-[11px] text-slate-500">
                Open your school on Google Maps → click <strong>Share</strong> →
                copy the <strong>Share link</strong> or{" "}
                <strong>Embed a map</strong> HTML and paste it here.
              </p>

              {(data.mapEmbedUrl.startsWith(
                "https://www.google.com/maps/embed",
              ) ||
                data.mapEmbedUrl.startsWith(
                  "https://maps.google.com/maps?",
                )) && (
                <div className="h-44 rounded-lg overflow-hidden border border-slate-200">
                  <iframe
                    src={data.mapEmbedUrl}
                    title="Map Preview"
                    className="w-full h-full border-0"
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Timings & Announcement */}
          <section
            style={{ borderRadius: "var(--radius, 0.375rem)" }}
            className="bg-white border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-sm font-bold text-slate-900">
              Timings &amp; Announcement
            </h2>

            <Input
              label="Announcement Banner Text"
              value={data.marqueeText}
              onChange={(e) =>
                setData({ ...data, marqueeText: e.target.value })
              }
              placeholder="Admissions Open for New Session"
            />

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Summer Timing"
                value={data.timings.summer ?? ""}
                onChange={(e) =>
                  setData({
                    ...data,
                    timings: { ...data.timings, summer: e.target.value },
                  })
                }
                placeholder="7:30 AM – 1:30 PM"
              />

              <Input
                label="Winter Timing"
                value={data.timings.winter ?? ""}
                onChange={(e) =>
                  setData({
                    ...data,
                    timings: { ...data.timings, winter: e.target.value },
                  })
                }
                placeholder="8:30 AM – 2:30 PM"
              />
            </div>
          </section>

          {/* Website Sections */}
          <section
            style={{ borderRadius: "var(--radius, 0.375rem)" }}
            className="bg-white border border-slate-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900">
              Website Sections
            </h2>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {INSTITUTION_CAPABILITIES[data.schoolType].label}
            </span>

            <div className="grid sm:grid-cols-2 gap-3">
              {SECTIONS.filter((sec) =>
                isModuleAllowedForType(data.schoolType, sec.key),
              ).map((sec) => (
                <div
                  key={sec.key}
                  style={{ borderRadius: "var(--radius, 0.375rem)" }}
                  className="p-3 border border-slate-200 hover:bg-slate-50/70 transition"
                >
                  <Checkbox
                    checked={data.enabledModules[sec.key]}
                    onChange={(checked) =>
                      setData({
                        ...data,
                        enabledModules: {
                          ...data.enabledModules,
                          [sec.key]: checked,
                        },
                      })
                    }
                    label={sec.title}
                    description={sec.subtitle}
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <AppearanceTab
          schoolType={data.schoolType}
          value={data.themeConfig}
          schoolName={data.name}
          onChange={(nextTheme) => setData({ ...data, themeConfig: nextTheme })}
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
          href={`http://${data.slug}.${process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000"}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <span>View School Website</span>
          <FiExternalLink />
        </a>
      </div>
    </form>
  );
}
