"use client";

import { useEffect } from "react";
import { type FieldErrors, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { schoolSettingsFormSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  FormInput,
  FormMediaUpload,
  FormTextarea,
} from "@/components/admin/shared";
import type { SchoolSettings } from "./types";

export type SettingsSection = "branding" | "contact" | "timings";

type SettingsFormInput = z.input<typeof schoolSettingsFormSchema>;
type SettingsFormOutput = z.output<typeof schoolSettingsFormSchema>;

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
  branding: {
    title: "Edit Branding & Announcement",
    description:
      "Update institution name, logo, and the top announcement banner.",
  },
  contact: {
    title: "Edit Contact & Location",
    description:
      "Update phone numbers, WhatsApp, email, campus address, and Google Maps link.",
  },
  timings: {
    title: "Edit Campus Timings",
    description: "Update summer, winter, and administrative office hours.",
  },
};

const SECTION_FIELDS: Record<SettingsSection, (keyof SettingsFormInput)[]> = {
  branding: ["name", "logoUrl", "announcementText"],
  contact: ["phone", "whatsapp", "email", "address", "mapEmbedUrl"],
  timings: ["timings"],
};

function getFirstErrorMessage(err: unknown): string | null {
  if (!err || typeof err !== "object") return null;
  if ("message" in err && typeof err.message === "string" && err.message) {
    return err.message;
  }
  for (const val of Object.values(err)) {
    const found = getFirstErrorMessage(val);
    if (found) return found;
  }
  return null;
}

function toFormValues(data: SchoolSettings): SettingsFormInput {
  return {
    name: data.name ?? "",
    logoUrl: data.logoUrl ?? "",
    phone: data.phone ?? "",
    email: data.email ?? "",
    whatsapp: data.whatsapp ?? "",
    address: data.address ?? "",
    mapEmbedUrl: data.mapEmbedUrl ?? "",
    announcementText: data.announcementText ?? "",
    timings: {
      summer: data.timings?.summer ?? "",
      winter: data.timings?.winter ?? "",
      office: data.timings?.office ?? "",
    },
  };
}

export function SettingsSectionSheet({
  section,
  onOpenChange,
  data,
  saving,
  onSave,
}: SettingsSectionSheetProps) {
  const { control, handleSubmit, reset } = useForm<
    SettingsFormInput,
    unknown,
    SettingsFormOutput
  >({
    resolver: zodResolver(schoolSettingsFormSchema),
    mode: "onTouched",
    defaultValues: toFormValues(data),
  });

  useEffect(() => {
    if (section) {
      reset(toFormValues(data));
    }
  }, [section, data, reset]);

  async function handleFormSubmit(values: SettingsFormOutput) {
    const nextData: SchoolSettings = {
      ...data,
      name: values.name,
      logoUrl: values.logoUrl ?? "",
      phone: values.phone ?? "",
      email: values.email ?? "",
      whatsapp: values.whatsapp ?? "",
      address: values.address ?? "",
      mapEmbedUrl: values.mapEmbedUrl ?? "",
      announcementText: values.announcementText ?? "",
      timings: {
        ...(data.timings ?? {}),
        summer: values.timings?.summer ?? "",
        winter: values.timings?.winter ?? "",
        office: values.timings?.office ?? "",
      },
    };

    const ok = await onSave(nextData);
    if (ok) onOpenChange(false);
  }

  function onInvalid(errors: FieldErrors<SettingsFormInput>) {
    if (!section) return;
    const hasActiveSectionError = SECTION_FIELDS[section].some(
      (key) => key in errors,
    );
    if (!hasActiveSectionError) {
      toast.error(
        getFirstErrorMessage(errors) ||
          "Another settings section has invalid data. Please review and fix it.",
      );
    }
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
          onSubmit={handleSubmit(handleFormSubmit, onInvalid)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "branding" && (
            <>
              <FormInput
                control={control}
                name="name"
                label="Institution Name"
                placeholder="e.g. Green Valley Public School"
                required
                disabled={saving}
              />

              <FormMediaUpload
                control={control}
                name="logoUrl"
                label="Institution Logo"
                hint="Square PNG or SVG works best in the header"
                purpose="logo"
                kind="image"
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="announcementText"
                label="Top Announcement Bar"
                hint="Optional ticker shown at the top of your public site (max 240 chars)"
                rows={3}
                placeholder="Admissions open for 2026–27! Call reception for campus tour."
                disabled={saving}
              />
            </>
          )}

          {section === "contact" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name="phone"
                  label="Phone Number"
                  type="tel"
                  placeholder="+91 98765 43210"
                  disabled={saving}
                />

                <FormInput
                  control={control}
                  name="whatsapp"
                  label="WhatsApp Number"
                  type="tel"
                  placeholder="+91 98765 43210"
                  disabled={saving}
                />
              </div>

              <FormInput
                control={control}
                name="email"
                label="Official Email"
                type="email"
                placeholder="info@school.in"
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="address"
                label="Campus Address"
                rows={3}
                placeholder="Full street address, city, PIN code"
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="mapEmbedUrl"
                label="Google Maps Share Link or Embed Code"
                hint="Paste a maps.app.goo.gl link or the Google Maps iframe embed snippet"
                rows={2}
                placeholder="https://maps.app.goo.gl/..."
                disabled={saving}
              />
            </>
          )}

          {section === "timings" && (
            <>
              <FormInput
                control={control}
                name="timings.summer"
                label="Summer Timings"
                placeholder="e.g. 7:30 AM – 1:30 PM"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="timings.winter"
                label="Winter Timings"
                placeholder="e.g. 8:30 AM – 2:30 PM"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="timings.office"
                label="Office / Admissions Desk Hours"
                placeholder="e.g. Mon–Sat, 9:00 AM – 4:00 PM"
                disabled={saving}
              />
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
