"use client";

import { useState } from "react";
import { FiCheck, FiExternalLink, FiSave } from "react-icons/fi";
import { Button } from "@/components/ui/custom-button";
import { Tabs } from "@/components/ui/custom-tabs";
import { ContactAddressSection } from "./contact-address-section";
import { OptionalModulesSection } from "./optional-modules-section";
import { buildLiveSiteUrl } from "@/lib/url-helpers";
import { TimingsAnnouncementSection } from "./timings-announcement-section";
import type { SettingsTab } from "./types";
import { useSchoolSettings } from "./use-school-settings";
import ThemePreviewTab from "@/components/admin/preview/theme-preview-tab";

export default function SettingsForm() {
  const {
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
  } = useSchoolSettings();

  const [tab, setTab] = useState<SettingsTab>("details");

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

  const liveSiteUrl = buildLiveSiteUrl({slug: data.slug, customDomain: data.customDomain});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await saveSettings();
  }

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
          <ContactAddressSection data={data} onChangeField={updateField} />

          <TimingsAnnouncementSection
            announcementText={data.announcementText}
            timings={data.timings}
            onChangeAnnouncement={(val) => updateField("announcementText", val)}
            onChangeTiming={updateTiming}
          />

          <OptionalModulesSection
            schoolType={data.schoolType}
            enabledModules={data.enabledModules}
            onToggleModule={toggleModule}
          />
        </div>
      ) : (
        <ThemePreviewTab
          schoolType={data.schoolType}
          value={data.themeConfig}
          schoolName={data.name}
          onChange={updateTheme}
        />
      )}

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <Button
          type="submit"
          loading={saving}
          leftIcon={saved ? <FiCheck /> : <FiSave />}
        >
          {saving ? "Saving..." : saved ? "Saved" : "Save Settings"}
        </Button>

        <a
          href={liveSiteUrl?.href}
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