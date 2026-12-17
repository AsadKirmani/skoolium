"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-[11px] font-medium text-destructive">
      {message}
    </p>
  );
}

export function SettingsSectionSheet({
  section,
  onOpenChange,
  data,
  saving,
  onSave,
}: SettingsSectionSheetProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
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
              <FormField
                label="School Logo"
                hint="Square PNG or WebP recommended (shown in admin header, favicon & public website)"
              >
                <Controller
                  name="logoUrl"
                  control={control}
                  render={({ field }) => (
                    <MediaUpload
                      purpose="logo"
                      kind="image"
                      value={field.value}
                      onChange={field.onChange}
                      disabled={saving}
                    />
                  )}
                />
                <FieldError message={errors.logoUrl?.message} />
              </FormField>

              <FormField label="School Name" htmlFor="set-name" required>
                <Input
                  id="set-name"
                  aria-invalid={Boolean(errors.name)}
                  {...register("name")}
                />
                <FieldError message={errors.name?.message} />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Phone Number" htmlFor="set-phone">
                  <Input
                    id="set-phone"
                    placeholder="+91 98765 43210"
                    {...register("phone")}
                  />
                  <FieldError message={errors.phone?.message} />
                </FormField>

                <FormField label="WhatsApp Number" htmlFor="set-whatsapp">
                  <Input
                    id="set-whatsapp"
                    placeholder="919876543210"
                    {...register("whatsapp")}
                  />
                  <FieldError message={errors.whatsapp?.message} />
                </FormField>
              </div>

              <FormField label="Email Address" htmlFor="set-email">
                <Input
                  id="set-email"
                  type="email"
                  placeholder="office@school.edu.in"
                  aria-invalid={Boolean(errors.email)}
                  {...register("email")}
                />
                <FieldError message={errors.email?.message} />
              </FormField>

              <FormField label="School Address" htmlFor="set-address">
                <Textarea
                  id="set-address"
                  rows={2}
                  placeholder="Area, City, State"
                  {...register("address")}
                />
                <FieldError message={errors.address?.message} />
              </FormField>

              <FormField
                label="Google Maps Embed / Share Link"
                htmlFor="set-map"
                hint="Open Google Maps → Share → Embed a map or Share link and paste here"
              >
                <Input
                  id="set-map"
                  placeholder="https://www.google.com/maps/embed?..."
                  aria-invalid={Boolean(errors.mapEmbedUrl)}
                  {...register("mapEmbedUrl")}
                />
                <FieldError message={errors.mapEmbedUrl?.message} />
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
                  placeholder="Admissions Open for New Session"
                  {...register("announcementText")}
                />
                <FieldError message={errors.announcementText?.message} />
              </FormField>

              <FormField label="Summer Timing" htmlFor="set-summer">
                <Input
                  id="set-summer"
                  placeholder="7:30 AM – 1:30 PM"
                  {...register("timings.summer")}
                />
                <FieldError message={errors.timings?.summer?.message} />
              </FormField>

              <FormField label="Winter Timing" htmlFor="set-winter">
                <Input
                  id="set-winter"
                  placeholder="8:30 AM – 2:30 PM"
                  {...register("timings.winter")}
                />
                <FieldError message={errors.timings?.winter?.message} />
              </FormField>

              <FormField label="Office Timing" htmlFor="set-office">
                <Input
                  id="set-office"
                  placeholder="9:00 AM – 4:00 PM"
                  {...register("timings.office")}
                />
                <FieldError message={errors.timings?.office?.message} />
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
