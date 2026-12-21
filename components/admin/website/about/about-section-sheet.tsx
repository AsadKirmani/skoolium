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
import type { AboutFormState, AboutSection } from "./types";

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || val.startsWith("/") || /^https?:\/\/.+/i.test(val),
    "Enter a valid image URL",
  );

const aboutFormSchema = z.object({
  history: z.string().trim().max(3000, "History text is too long"),
  vision: z.string().trim().max(1000, "Vision statement is too long"),
  mission: z.string().trim().max(1000, "Mission statement is too long"),
  principalName: z.string().trim().max(100, "Name is too long"),
  principalTitle: z.string().trim().max(80, "Title is too long"),
  principalPhotoUrl: optionalUrl,
  principalMessage: z.string().trim().max(3000, "Message is too long"),
});

type AboutSchemaValues = z.infer<typeof aboutFormSchema>;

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

function toFormValues(about: AboutFormState): AboutSchemaValues {
  return {
    history: about.history ?? "",
    vision: about.vision ?? "",
    mission: about.mission ?? "",
    principalName: about.principalName ?? "",
    principalTitle: about.principalTitle ?? "",
    principalPhotoUrl: about.principalPhotoUrl ?? "",
    principalMessage: about.principalMessage ?? "",
  };
}

export function AboutSectionSheet({
  section,
  onOpenChange,
  about,
  saving,
  onSave,
}: AboutSectionSheetProps) {
  const { control, handleSubmit, reset } = useForm<AboutSchemaValues>({
    resolver: zodResolver(aboutFormSchema),
    mode: "onTouched",
    defaultValues: toFormValues(about),
  });

  useEffect(() => {
    if (section) {
      reset(toFormValues(about));
    }
  }, [section, about, reset]);

  async function onSubmit(values: AboutSchemaValues) {
    const ok = await onSave({
      ...about,
      ...values,
    });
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
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "overview" && (
            <>
              <FormTextarea
                control={control}
                name="history"
                label="About / History"
                rows={5}
                placeholder="Write about the institution's founding year, heritage, and core values..."
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="vision"
                label="Our Vision"
                rows={3}
                placeholder="Institution vision statement..."
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="mission"
                label="Our Mission"
                rows={3}
                placeholder="Institution mission statement..."
                disabled={saving}
              />
            </>
          )}

          {section === "principal" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name="principalName"
                  label="Name"
                  placeholder="e.g. Dr. Rajesh Sharma"
                  disabled={saving}
                />

                <FormInput
                  control={control}
                  name="principalTitle"
                  label="Title / Designation"
                  placeholder="Principal / Director"
                  disabled={saving}
                />
              </div>

              <FormMediaUpload
                control={control}
                name="principalPhotoUrl"
                label="Portrait Photo"
                hint="Optional leadership portrait displayed alongside the message"
                purpose="about"
                kind="image"
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="principalMessage"
                label="Message"
                rows={6}
                placeholder="Write the Principal or Director's message to parents and students..."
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
          <Button type="submit" form="about-section-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
