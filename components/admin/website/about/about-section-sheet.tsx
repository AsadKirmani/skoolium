"use client";

import { useEffect } from "react";
import { type FieldErrors, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { aboutContentSchema } from "@/lib/validators";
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

type AboutSchemaInput = z.input<typeof aboutContentSchema>;
type AboutSchemaOutput = z.output<typeof aboutContentSchema>;

const SECTION_FIELDS: Record<AboutSection, (keyof AboutSchemaInput)[]> = {
  overview: ["history", "vision", "mission"],
  principal: [
    "principalName",
    "principalTitle",
    "principalPhotoUrl",
    "principalMessage",
  ],
};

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

function toFormValues(about: AboutFormState): AboutSchemaInput {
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
  const { control, handleSubmit, reset } = useForm<
    AboutSchemaInput,
    unknown,
    AboutSchemaOutput
  >({
    resolver: zodResolver(aboutContentSchema),
    mode: "onTouched",
    defaultValues: toFormValues(about),
  });

  useEffect(() => {
    if (section) {
      reset(toFormValues(about));
    }
  }, [section, about, reset]);

  async function onSubmit(values: AboutSchemaOutput) {
    const ok = await onSave({
      ...about,
      history: values.history ?? "",
      vision: values.vision ?? "",
      mission: values.mission ?? "",
      principalName: values.principalName ?? "",
      principalTitle: values.principalTitle ?? "",
      principalPhotoUrl: values.principalPhotoUrl ?? "",
      principalMessage: values.principalMessage ?? "",
    });
    if (ok) onOpenChange(false);
  }

  function onInvalid(errors: FieldErrors<AboutSchemaInput>) {
    if (!section) return;
    const hasActiveSectionError = SECTION_FIELDS[section].some(
      (key) => key in errors,
    );
    if (!hasActiveSectionError) {
      toast.error(
        getFirstErrorMessage(errors) ||
          "Another About section has invalid data. Please review and fix it.",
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
          id="about-section-form"
          onSubmit={handleSubmit(onSubmit, onInvalid)}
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
