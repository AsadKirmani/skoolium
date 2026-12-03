"use client";

import { useEffect, useState } from "react";
import { FiSave, FiCheck } from "react-icons/fi";
import type { ThemeConfig, EnabledModules, SchoolTimings } from "@/db/schema";

interface SchoolSettings {
  name: string;
  slug: string;
  phone: string;
  email: string;
  whatsapp: string;
  address: string;
  marqueeText: string;
  timings: SchoolTimings;
  themeConfig: ThemeConfig;
  enabledModules: EnabledModules;
}

const MODULE_LABELS: { key: keyof EnabledModules; label: string; desc: string }[] = [
  { key: "marquee", label: "Top Announcement Marquee", desc: "Show scrolling/highlighted bar below navbar" },
  { key: "achievements", label: "Achievements & Toppers", desc: "Display board toppers / achievers section" },
  { key: "mandatoryDisclosure", label: "Mandatory Disclosure", desc: "Show CBSE/Board disclosure link & page" },
  { key: "tcVerification", label: "TC Verification", desc: "Enable online Transfer Certificate lookup" },
  { key: "videoGallery", label: "Video Gallery", desc: "Show embedded YouTube videos in gallery" },
  { key: "admissionCrm", label: "Online Admission Form (CRM)", desc: "Accept public enquiries directly into CRM" },
];

export default function SettingsForm() {
  const [data, setData] = useState<SchoolSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((res) => {
        if (res.school) {
          setData({
            ...res.school,
            phone: res.school.phone ?? "",
            email: res.school.email ?? "",
            whatsapp: res.school.whatsapp ?? "",
            address: res.school.address ?? "",
            marqueeText: res.school.marqueeText ?? "",
            timings: res.school.timings ?? {},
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

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    setSaving(false);
    if (!res.ok) {
      const err = await res.json();
      setError(err.error || "Failed to save settings");
      return;
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Loading school settings...</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {error && (
        <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3">
          {error}
        </div>
      )}

      {/* 1. Basic Profile & Contact */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
          School Profile &amp; Contact
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">School Name</label>
            <input
              required
              value={data.name}
              onChange={(e) => setData({ ...data, name: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input
              value={data.phone}
              onChange={(e) => setData({ ...data, phone: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={data.email}
              onChange={(e) => setData({ ...data, email: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WhatsApp Number (with country code)
            </label>
            <input
              value={data.whatsapp}
              onChange={(e) => setData({ ...data, whatsapp: e.target.value })}
              placeholder="919876543210"
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
            <input
              value={data.address}
              onChange={(e) => setData({ ...data, address: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 2. Marquee & Timings */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
          Marquee &amp; School Timings
        </h2>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Top Marquee Announcement
          </label>
          <input
            value={data.marqueeText}
            onChange={(e) => setData({ ...data, marqueeText: e.target.value })}
            placeholder="Admissions Open for Session 2026–27..."
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Summer Timings</label>
            <input
              value={data.timings.summer ?? ""}
              onChange={(e) =>
                setData({ ...data, timings: { ...data.timings, summer: e.target.value } })
              }
              placeholder="7:20 AM – 1:30 PM"
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Winter Timings</label>
            <input
              value={data.timings.winter ?? ""}
              onChange={(e) =>
                setData({ ...data, timings: { ...data.timings, winter: e.target.value } })
              }
              placeholder="8:20 AM – 2:30 PM"
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 3. Theme Colors */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
          Website Theme Colors
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {(["primary", "accent", "surface"] as const).map((colorKey) => (
            <div key={colorKey} className="border border-slate-200 rounded-md p-3 flex items-center gap-3">
              <input
                type="color"
                value={data.themeConfig[colorKey]}
                onChange={(e) =>
                  setData({
                    ...data,
                    themeConfig: { ...data.themeConfig, [colorKey]: e.target.value },
                  })
                }
                className="w-10 h-10 rounded cursor-pointer border-0 bg-transparent"
              />
              <div>
                <p className="text-xs font-bold uppercase text-slate-700">{colorKey}</p>
                <p className="text-xs font-mono text-slate-500">{data.themeConfig[colorKey]}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Enabled Modules */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
          Website Modules (Feature Flags)
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {MODULE_LABELS.map((mod) => (
            <label
              key={mod.key}
              className="flex items-start gap-3 p-3 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={data.enabledModules[mod.key]}
                onChange={(e) =>
                  setData({
                    ...data,
                    enabledModules: {
                      ...data.enabledModules,
                      [mod.key]: e.target.checked,
                    },
                  })
                }
                className="mt-1"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">{mod.label}</p>
                <p className="text-xs text-slate-500">{mod.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Save Button */}
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-md text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
        >
          {saved ? <FiCheck /> : <FiSave />}
          {saving ? "Saving..." : saved ? "Settings Saved" : "Save Changes"}
        </button>

        <a
          href={`http://${data.slug}.${process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000"}`}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          Preview Live Website →
        </a>
      </div>
    </form>
  );
}