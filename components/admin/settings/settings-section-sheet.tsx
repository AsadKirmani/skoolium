"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/admin/shared";
import type { SettingsSection } from "./settings-overview";
import type { SchoolSettings } from "./types";

interface SettingsSectionSheetProps {
  section: SettingsSection | null;
  onOpenChange: (open: boolean) => void;
  data: SchoolSettings;
  saving: boolean;
  onSave: (nextData: SchoolSettings) => Promise<boolean>;
}

const SECTION_META: Record<
  SettingsSection,
  { title: string; description: string }
> = {
  contact: {
    title: "Edit Contact & Address",
    description:
      "Update school name, phone, WhatsApp, email, address, and map location.",
  },
  timings: {
    title: "Edit Timings & Announcement",
    description:
      "Update the public announcement bar and seasonal school timings.",
  },
};

export function SettingsSectionSheet({
  section,
  onOpenChange,
  data,
  saving,
  onSave,
}: SettingsSectionSheetProps) {
  const [draft, setDraft] = useState<SchoolSettings>(data);

  useEffect(() => {
    if (section) setDraft(data);
  }, [section, data]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSave(draft);
    if (ok) onOpenChange(false);
  }

  const meta = section ? SECTION_META[section] : null;

  return (
    <Sheet
      open={Boolean(section)}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-lg">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>{meta?.title}</SheetTitle>
          <SheetDescription>{meta?.description}</SheetDescription>
        </SheetHeader>

        <form
          id="settings-section-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "contact" && (
            <>
              <FormField label="School Name" htmlFor="set-name" required>
                <Input
                  id="set-name"
                  required
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Phone Number" htmlFor="set-phone">
                  <Input
                    id="set-phone"
                    value={draft.phone}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    placeholder="+91 98765 43210"
                  />
                </FormField>

                <FormField label="WhatsApp Number" htmlFor="set-whatsapp">
                  <Input
                    id="set-whatsapp"
                    value={draft.whatsapp}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        whatsapp: e.target.value,
                      }))
                    }
                    placeholder="919876543210"
                  />
                </FormField>
              </div>

              <FormField label="Email Address" htmlFor="set-email">
                <Input
                  id="set-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="office@school.edu.in"
                />
              </FormField>

              <FormField label="School Address" htmlFor="set-address">
                <Textarea
                  id="set-address"
                  rows={2}
                  value={draft.address}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, address: e.target.value }))
                  }
                  placeholder="Area, City, State"
                />
              </FormField>

              <FormField
                label="Google Maps Embed / Share Link"
                htmlFor="set-map"
                hint="Open Google Maps → Share → Embed a map or Share link and paste here"
              >
                <Input
                  id="set-map"
                  value={draft.mapEmbedUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      mapEmbedUrl: e.target.value,
                    }))
                  }
                  placeholder="https://www.google.com/maps/embed?..."
                />
              </FormField>
            </>
          )}

          {section === "timings" && (
            <>
              <FormField
                label="Announcement Bar"
                htmlFor="set-announce"
                hint="Leave blank to hide the announcement bar on your public website"
              >
                <Input
                  id="set-announce"
                  value={draft.announcementText}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      announcementText: e.target.value,
                    }))
                  }
                  placeholder="Admissions Open for New Session"
                />
              </FormField>

              <FormField label="Summer Timing" htmlFor="set-summer">
                <Input
                  id="set-summer"
                  value={draft.timings.summer ?? ""}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      timings: { ...prev.timings, summer: e.target.value },
                    }))
                  }
                  placeholder="7:30 AM – 1:30 PM"
                />
              </FormField>

              <FormField label="Winter Timing" htmlFor="set-winter">
                <Input
                  id="set-winter"
                  value={draft.timings.winter ?? ""}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      timings: { ...prev.timings, winter: e.target.value },
                    }))
                  }
                  placeholder="8:30 AM – 2:30 PM"
                />
              </FormField>

              <FormField label="Office Timing" htmlFor="set-office">
                <Input
                  id="set-office"
                  value={draft.timings.office ?? ""}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      timings: { ...prev.timings, office: e.target.value },
                    }))
                  }
                  placeholder="9:00 AM – 4:00 PM"
                />
              </FormField>
            </>
          )}
        </form>

        <SheetFooter className="border-t border-border bg-surface-muted/50 px-4 py-3">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="settings-section-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}