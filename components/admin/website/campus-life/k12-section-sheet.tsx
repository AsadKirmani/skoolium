"use client";

import { useEffect } from "react";
import { type FieldErrors, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import type { InstitutionContent } from "@/types/school";
import { k12InstitutionContentSchema } from "@/lib/validators";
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
  FormSelect,
  FormTextarea,
} from "@/components/admin/shared";

export type K12Content = NonNullable<InstitutionContent["k12"]>;
export type K12Section = "academics" | "transport" | "facilities" | "clubs";

const CLUB_TYPE_OPTIONS = [
  { value: "club", label: "Club" },
  { value: "house", label: "House" },
  { value: "activity", label: "Activity" },
] as const;

const k12Shape = k12InstitutionContentSchema.shape;

const k12FormSchema = z.object({
  boardName: k12Shape.boardName,
  affiliationNumber: k12Shape.affiliationNumber,
  academicCalendarUrl: k12Shape.academicCalendarUrl,
  examScheduleUrl: k12Shape.examScheduleUrl,
  handbookUrl: k12Shape.handbookUrl,
  curriculumOverview: k12Shape.curriculumOverview,
  reportCardNote: k12Shape.reportCardNote,
  transportRoutes: k12Shape.transportRoutes.unwrap(),
  facilities: k12Shape.facilities.unwrap(),
  clubsAndHouses: k12Shape.clubsAndHouses.unwrap(),
});

type K12FormInput = z.input<typeof k12FormSchema>;
type K12FormOutput = z.output<typeof k12FormSchema>;

const SECTION_FIELDS: Record<K12Section, (keyof K12FormInput)[]> = {
  academics: [
    "boardName",
    "affiliationNumber",
    "academicCalendarUrl",
    "examScheduleUrl",
    "handbookUrl",
    "curriculumOverview",
    "reportCardNote",
  ],
  transport: ["transportRoutes"],
  facilities: ["facilities"],
  clubs: ["clubsAndHouses"],
};

interface K12SectionSheetProps {
  section: K12Section | null;
  onOpenChange: (open: boolean) => void;
  data: K12Content;
  saving: boolean;
  onSave: (nextData: K12Content) => Promise<boolean>;
}

const SECTION_META: Record<K12Section, { title: string; description: string }> =
  {
    academics: {
      title: "Edit Board Affiliation & Policies",
      description:
        "Update board credentials, academic PDFs, curriculum overview, and assessment notes.",
    },
    transport: {
      title: "Edit Transport Routes",
      description: "Manage school bus routes, major stops, and pickup timings.",
    },
    facilities: {
      title: "Edit Campus Facilities",
      description:
        "List libraries, labs, sports infrastructure, and amenities.",
    },
    clubs: {
      title: "Edit Clubs, Houses & Activities",
      description: "Manage student houses, clubs, and co-curricular societies.",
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

function toFormValues(data: K12Content): K12FormInput {
  return {
    boardName: data.boardName ?? "",
    affiliationNumber: data.affiliationNumber ?? "",
    academicCalendarUrl: data.academicCalendarUrl ?? "",
    examScheduleUrl: data.examScheduleUrl ?? "",
    handbookUrl: data.handbookUrl ?? "",
    curriculumOverview: data.curriculumOverview ?? "",
    reportCardNote: data.reportCardNote ?? "",
    transportRoutes: (data.transportRoutes ?? []).map((r) => ({
      routeName: r.routeName ?? "",
      timing: r.timing ?? "",
      stops: r.stops ?? "",
    })),
    facilities: (data.facilities ?? []).map((f) => ({
      name: f.name ?? "",
      description: f.description ?? "",
    })),
    clubsAndHouses: (data.clubsAndHouses ?? []).map((c) => ({
      name: c.name ?? "",
      type: c.type ?? "club",
      description: c.description ?? "",
    })),
  };
}

export function K12SectionSheet({
  section,
  onOpenChange,
  data,
  saving,
  onSave,
}: K12SectionSheetProps) {
  const { control, handleSubmit, reset } = useForm<
    K12FormInput,
    unknown,
    K12FormOutput
  >({
    resolver: zodResolver(k12FormSchema),
    mode: "onTouched",
    defaultValues: toFormValues(data),
  });

  const routeArray = useFieldArray({ control, name: "transportRoutes" });
  const facilityArray = useFieldArray({ control, name: "facilities" });
  const clubArray = useFieldArray({ control, name: "clubsAndHouses" });

  useEffect(() => {
    if (section) reset(toFormValues(data));
  }, [section, data, reset]);

  async function onSubmit(values: K12FormOutput) {
    const ok = await onSave({
      ...data,
      boardName: values.boardName ?? "",
      affiliationNumber: values.affiliationNumber ?? "",
      academicCalendarUrl: values.academicCalendarUrl ?? "",
      examScheduleUrl: values.examScheduleUrl ?? "",
      handbookUrl: values.handbookUrl ?? "",
      curriculumOverview: values.curriculumOverview ?? "",
      reportCardNote: values.reportCardNote ?? "",
      transportRoutes: values.transportRoutes.map((r) => ({
        routeName: r.routeName,
        stops: r.stops,
        timing: r.timing ?? "",
      })),
      facilities: values.facilities.map((f) => ({
        name: f.name,
        description: f.description ?? "",
      })),
      clubsAndHouses: values.clubsAndHouses.map((c) => ({
        name: c.name,
        type: c.type,
        description: c.description ?? "",
      })),
    });
    if (ok) onOpenChange(false);
  }

  function onInvalid(errors: FieldErrors<K12FormInput>) {
    if (!section) return;
    const hasActiveSectionError = SECTION_FIELDS[section].some(
      (key) => key in errors,
    );
    if (!hasActiveSectionError) {
      toast.error(
        getFirstErrorMessage(errors) ||
          "Another K-12 section has invalid data. Please review and fix it.",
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
          id="k12-section-form"
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "academics" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name="boardName"
                  label="Board Name"
                  placeholder="e.g. CBSE / ICSE / UP Board"
                  disabled={saving}
                />

                <FormInput
                  control={control}
                  name="affiliationNumber"
                  label="Affiliation Number"
                  placeholder="e.g. 2130456"
                  disabled={saving}
                />
              </div>

              <FormMediaUpload
                control={control}
                name="academicCalendarUrl"
                label="Academic Calendar PDF"
                purpose="campus"
                kind="pdf"
                disabled={saving}
              />

              <FormMediaUpload
                control={control}
                name="examScheduleUrl"
                label="Exam Schedule PDF"
                purpose="campus"
                kind="pdf"
                disabled={saving}
              />

              <FormMediaUpload
                control={control}
                name="handbookUrl"
                label="School Policies / Handbook PDF"
                purpose="campus"
                kind="pdf"
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="curriculumOverview"
                label="Curriculum Overview"
                rows={3}
                placeholder="Curriculum & subject overview..."
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="reportCardNote"
                label="Assessment & Report Card Note"
                rows={2}
                placeholder="Results / report card distribution note..."
                disabled={saving}
              />
            </>
          )}

          {section === "transport" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Bus routes
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    routeArray.append({ routeName: "", stops: "", timing: "" })
                  }
                >
                  Add Route
                </Button>
              </div>

              {routeArray.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Route #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove route"
                      disabled={saving}
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() => routeArray.remove(idx)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormInput
                      control={control}
                      name={`transportRoutes.${idx}.routeName`}
                      label="Route Name"
                      placeholder="e.g. Route 1"
                      required
                      disabled={saving}
                    />
                    <FormInput
                      control={control}
                      name={`transportRoutes.${idx}.timing`}
                      label="Pickup Timing"
                      placeholder="e.g. 7:15 AM"
                      disabled={saving}
                    />
                  </div>

                  <FormInput
                    control={control}
                    name={`transportRoutes.${idx}.stops`}
                    label="Major Stops"
                    placeholder="Comma-separated stops"
                    required
                    disabled={saving}
                  />
                </div>
              ))}
            </div>
          )}

          {section === "facilities" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Campus facilities
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    facilityArray.append({ name: "", description: "" })
                  }
                >
                  Add Facility
                </Button>
              </div>

              {facilityArray.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Facility #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove facility"
                      disabled={saving}
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() => facilityArray.remove(idx)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <FormInput
                    control={control}
                    name={`facilities.${idx}.name`}
                    label="Facility Name"
                    placeholder="e.g. Robotics Lab"
                    required
                    disabled={saving}
                  />

                  <FormInput
                    control={control}
                    name={`facilities.${idx}.description`}
                    label="Description"
                    placeholder="Short description"
                    disabled={saving}
                  />
                </div>
              ))}
            </div>
          )}

          {section === "clubs" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Clubs, houses &amp; activities
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    clubArray.append({
                      name: "",
                      type: "club",
                      description: "",
                    })
                  }
                >
                  Add Item
                </Button>
              </div>

              {clubArray.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Item #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove item"
                      disabled={saving}
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() => clubArray.remove(idx)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <FormInput
                      control={control}
                      name={`clubsAndHouses.${idx}.name`}
                      label="Name"
                      placeholder="e.g. Tagore House"
                      required
                      disabled={saving}
                      fieldClassName="sm:col-span-2"
                    />
                    <FormSelect
                      control={control}
                      name={`clubsAndHouses.${idx}.type`}
                      label="Type"
                      options={CLUB_TYPE_OPTIONS}
                      required
                      disabled={saving}
                      triggerClassName="h-9"
                    />
                  </div>

                  <FormInput
                    control={control}
                    name={`clubsAndHouses.${idx}.description`}
                    label="Description"
                    placeholder="Short description"
                    disabled={saving}
                  />
                </div>
              ))}
            </div>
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
          <Button type="submit" form="k12-section-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
