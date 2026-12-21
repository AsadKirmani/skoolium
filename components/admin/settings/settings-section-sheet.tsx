"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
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
import type { SettingsSection } from "./settings-overview";
import type { SchoolSettings } from "./types";

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || val.startsWith("/") || /^https?:\/\/.+/i.test(val),
    "Enter a valid URL",
  );

const settingsFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "School name must be at least 2 characters")
    .max(120, "School name is too long"),
  logoUrl: optionalUrl,
  phone: z.string().trim().max(30, "Phone number is too long"),
  whatsapp: z.string().trim().max(30, "WhatsApp number is too long"),
  email: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || z.string().email().safeParse(val).success,
      "Enter a valid email address",
    ),
  address: z.string().trim().max(300, "Address is too long"),
  mapEmbedUrl: optionalUrl,
  announcementText: z.string().trim().max(240, "Announcement is too long"),
  timings: z.object({
    summer: z.string().trim().max(100),
    winter: z.string().trim().max(100),
    office: z.string().trim().max(100),
  }),
});

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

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
    title: "Edit Branding, Contact & Address",
    description:
      "Update school logo, name, phone, WhatsApp, email, address, and map location.",
  },
  timings: {
    title: "Edit Timings & Announcement",
    description:
      "Update the public announcement bar and seasonal school timings.",
  },
};

function toFormValues(data: SchoolSettings): SettingsFormValues {
  return {
    name: data.name ?? "",
    logoUrl: data.logoUrl ?? "",
    phone: data.phone ?? "",
    whatsapp: data.whatsapp ?? "",
    email: data.email ?? "",
    address: data.address ?? "",
    mapEmbedUrl: data.mapEmbedUrl ?? "",
    announcementText: data.announcementText ?? "",
    timings: {
      summer: data.timings.summer ?? "",
      winter: data.timings.winter ?? "",
      office: data.timings.office ?? "",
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
  const { control, handleSubmit, reset } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    mode: "onTouched",
    defaultValues: toFormValues(data),
  });

  useEffect(() => {
    if (section) {
      reset(toFormValues(data));
    }
  }, [section, data, reset]);

  const onSubmit = async (values: SettingsFormValues) => {
    const ok = await onSave({
      ...data,
      ...values,
      timings: {
        summer: values.timings.summer,
        winter: values.timings.winter,
        office: values.timings.office,
      },
    });
    if (ok) onOpenChange(false);
  };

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
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "contact" && (
            <>
              <FormMediaUpload
                control={control}
                name="logoUrl"
                label="School Logo"
                hint="Square PNG or WebP recommended (shown in admin header, favicon & public website)"
                purpose="logo"
                kind="image"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="name"
                label="School Name"
                required
                disabled={saving}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name="phone"
                  label="Phone Number"
                  placeholder="+91 98765 43210"
                  disabled={saving}
                />
                <FormInput
                  control={control}
                  name="whatsapp"
                  label="WhatsApp Number"
                  placeholder="919876543210"
                  disabled={saving}
                />
              </div>

              <FormInput
                control={control}
                name="email"
                label="Email Address"
                type="email"
                placeholder="office@school.edu.in"
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="address"
                label="School Address"
                rows={2}
                placeholder="Area, City, State"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="mapEmbedUrl"
                label="Google Maps Embed / Share Link"
                hint="Open Google Maps - Share - Embed a map or Share link and paste here"
                placeholder="https://www.google.com/maps/embed?..."
                disabled={saving}
              />
            </>
          )}

          {section === "timings" && (
            <>
              <FormInput
                control={control}
                name="announcementText"
                label="Announcement Bar"
                hint="Leave blank to hide the announcement bar on your public website"
                placeholder="Admissions Open for New Session"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="timings.summer"
                label="Summer Timing"
                placeholder="7:30 AM – 1:30 PM"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="timings.winter"
                label="Winter Timing"
                placeholder="8:30 AM – 2:30 PM"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="timings.office"
                label="Office Timing"
                placeholder="9:00 AM – 4:00 PM"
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
