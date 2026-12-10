"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { buildLiveSiteUrl } from "@/lib/url-helpers";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormSkeleton, PageHeader } from "@/components/admin/shared";
import ThemePreviewTab from "@/components/admin/preview/theme-preview-tab";
import { SettingsOverview, type SettingsSection } from "./settings-overview";
import { SettingsSectionSheet } from "./settings-section-sheet";
import type { SettingsTab } from "./types";
import { useSchoolSettings } from "./use-school-settings";

export default function SettingsForm() {
  const {
    data,
    loading,
    saving,
    togglingModule,
    persistSettings,
    toggleModule,
    updateTheme,
  } = useSchoolSettings();

  const [tab, setTab] = useState<SettingsTab>("details");
  const [editingSection, setEditingSection] = useState<SettingsSection | null>(
    null,
  );

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="School Settings"
          description="Manage public website branding, contact details, timings, and active modules."
        />
        <div className="max-w-4xl space-y-5">
          <FormSkeleton fields={4} />
          <FormSkeleton fields={3} />
        </div>
      </div>
    );
  }

  const liveSiteUrl = buildLiveSiteUrl({
    slug: data.slug,
    customDomain: data.customDomain,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="School Settings"
        description="Manage public website branding, contact details, timings, and active modules."
        actions={
          <>
            {liveSiteUrl && (
              <a
                href={liveSiteUrl.href}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                Visit Live Site
              </a>
            )}
            {tab === "look" && (
              <Button
                type="button"
                disabled={saving}
                onClick={() => void persistSettings(data, "Theme saved")}
              >
                {saving && <Loader2 className="size-3.5 animate-spin" />}
                {saving ? "Saving..." : "Save Theme"}
              </Button>
            )}
          </>
        }
      />

      <Tabs
        value={tab}
        onValueChange={(val) => setTab(String(val) as SettingsTab)}
        className="space-y-5"
      >
        <div className="border-b border-border">
          <TabsList variant="line" className="h-9 gap-4">
            <TabsTrigger value="details" className="px-1 text-xs font-semibold">
              School Info &amp; Modules
            </TabsTrigger>
            <TabsTrigger value="look" className="px-1 text-xs font-semibold">
              Colors &amp; Style
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="details">
          <SettingsOverview
            data={data}
            togglingModule={togglingModule}
            onEditSection={(section) => setEditingSection(section)}
            onToggleModule={toggleModule}
          />
        </TabsContent>

        <TabsContent value="look">
          <ThemePreviewTab
            schoolType={data.schoolType}
            value={data.themeConfig}
            schoolName={data.name}
            onChange={updateTheme}
          />
        </TabsContent>
      </Tabs>

      <SettingsSectionSheet
        section={editingSection}
        onOpenChange={(open) => {
          if (!open) setEditingSection(null);
        }}
        data={data}
        saving={saving}
        onSave={(nextData) => persistSettings(nextData, "Settings updated")}
      />
    </div>
  );
}