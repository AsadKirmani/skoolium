"use client";

import { useState } from "react";
import { FormSkeleton, PageHeader } from "@/components/admin/shared";
import { AboutOverview } from "./about-overview";
import { AboutSectionSheet } from "./about-section-sheet";
import { useAbout } from "./use-about";
import type { AboutSection } from "./types";

export function AboutManager() {
  const { about, loading, saving, saveAbout } = useAbout();
  const [editingSection, setEditingSection] = useState<AboutSection | null>(
    null,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="About Us"
        description="Manage institution history, vision & mission, and the Principal or Director's message."
      />

      {loading ? (
        <div className="max-w-4xl space-y-5">
          <FormSkeleton fields={3} />
          <FormSkeleton fields={3} />
        </div>
      ) : (
        <AboutOverview
          about={about}
          onEditSection={(section) => setEditingSection(section)}
        />
      )}

      <AboutSectionSheet
        section={editingSection}
        onOpenChange={(open) => {
          if (!open) setEditingSection(null);
        }}
        about={about}
        saving={saving}
        onSave={saveAbout}
      />
    </div>
  );
}