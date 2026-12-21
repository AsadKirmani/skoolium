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
import { FormField, MediaUpload } from "@/components/admin/shared";
import type { AboutFormState, AboutSection } from "./types";

interface AboutSectionSheetProps {
  section: AboutSection | null;
  onOpenChange: (open: boolean) => void;
  about: AboutFormState;
  saving: boolean;
  onSave: (nextAbout: AboutFormState) => Promise<boolean>;
}

const SECTION_META: Record<
  AboutSection,
  { title: string; description: string }
> = {
  overview: {
    title: "Edit Institution Overview",
    description: "Update school history, vision, and mission statements.",
  },
  principal: {
    title: "Edit Leadership Message",
    description:
      "Update Principal or Director details, portrait photo, and message.",
  },
};

export function AboutSectionSheet({
  section,
  onOpenChange,
  about,
  saving,
  onSave,
}: AboutSectionSheetProps) {
  const [draft, setDraft] = useState<AboutFormState>(about);

  useEffect(() => {
    if (section) setDraft(about);
  }, [section, about]);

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
          id="about-section-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "overview" && (
            <>
              <FormField label="About / History" htmlFor="about-history">
                <Textarea
                  id="about-history"
                  rows={5}
                  value={draft.history}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, history: e.target.value }))
                  }
                  placeholder="Write about the institution's founding year, heritage, and core values..."
                />
              </FormField>

              <FormField label="Our Vision" htmlFor="about-vision">
                <Textarea
                  id="about-vision"
                  rows={3}
                  value={draft.vision}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, vision: e.target.value }))
                  }
                  placeholder="Institution vision statement..."
                />
              </FormField>

              <FormField label="Our Mission" htmlFor="about-mission">
                <Textarea
                  id="about-mission"
                  rows={3}
                  value={draft.mission}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, mission: e.target.value }))
                  }
                  placeholder="Institution mission statement..."
                />
              </FormField>
            </>
          )}

          {section === "principal" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Name" htmlFor="principal-name">
                  <Input
                    id="principal-name"
                    value={draft.principalName}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        principalName: e.target.value,
                      }))
                    }
                    placeholder="e.g. Dr. Rajesh Sharma"
                  />
                </FormField>

                <FormField
                  label="Title / Designation"
                  htmlFor="principal-title"
                >
                  <Input
                    id="principal-title"
                    value={draft.principalTitle}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        principalTitle: e.target.value,
                      }))
                    }
                    placeholder="Principal / Director"
                  />
                </FormField>
              </div>

              <FormField
                label="Portrait Photo"
                hint="Optional leadership portrait displayed alongside the message"
              >
                <MediaUpload
                  purpose="about"
                  kind="image"
                  value={draft.principalPhotoUrl}
                  onChange={(principalPhotoUrl) =>
                    setDraft((prev) => ({ ...prev, principalPhotoUrl }))
                  }
                />
              </FormField>

              <FormField label="Message" htmlFor="principal-message">
                <Textarea
                  id="principal-message"
                  rows={6}
                  value={draft.principalMessage}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      principalMessage: e.target.value,
                    }))
                  }
                  placeholder="Write the Principal or Director's message to parents and students..."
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
          <Button type="submit" form="about-section-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}