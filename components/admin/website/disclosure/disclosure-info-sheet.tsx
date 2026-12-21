"use client";

import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { Switch } from "@/components/ui/switch";
import { FormInput } from "@/components/admin/shared";
import type { DisclosureInfoState, DisclosureSection } from "./types";

const optionalNonNegInt = z
  .string()
  .trim()
  .refine((val) => val === "" || /^\d+$/.test(val), "Enter a valid number");

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^https?:\/\/.+/i.test(val),
    "Enter a valid URL starting with https://",
  );

function buildDisclosureSchema(section: DisclosureSection | null) {
  return z.object({
    general: z.object({
      affiliationNo: z
        .string()
        .trim()
        .max(40, "Affiliation number is too long"),
      schoolCode: z.string().trim().max(40, "School code is too long"),
      principalName: z.string().trim().max(100, "Principal name is too long"),
      principalQualification: z
        .string()
        .trim()
        .max(120, "Qualification is too long"),
    }),
    staff: z.object({
      totalTeachers:
        section === "staff" ? optionalNonNegInt : z.string().trim(),
      pgt: section === "staff" ? optionalNonNegInt : z.string().trim(),
      tgt: section === "staff" ? optionalNonNegInt : z.string().trim(),
      prt: section === "staff" ? optionalNonNegInt : z.string().trim(),
      teacherSectionRatio: z.string().trim().max(40, "Ratio text is too long"),
      specialEducator: z.string().trim().max(120, "Text is too long"),
      counsellor: z.string().trim().max(120, "Text is too long"),
    }),
    infrastructure: z.object({
      campusAreaSqMtr: z
        .string()
        .trim()
        .max(80, "Campus area text is too long"),
      classroomsCount: z
        .string()
        .trim()
        .max(120, "Classrooms text is too long"),
      labsCount: z.string().trim().max(160, "Labs text is too long"),
      girlsToilets:
        section === "infrastructure" ? optionalNonNegInt : z.string().trim(),
      boysToilets:
        section === "infrastructure" ? optionalNonNegInt : z.string().trim(),
      inspectionVideoUrl:
        section === "infrastructure" ? optionalUrl : z.string().trim(),
      internetFacility: z.boolean(),
    }),
  });
}

type DisclosureFormValues = z.infer<ReturnType<typeof buildDisclosureSchema>>;

interface DisclosureInfoSheetProps {
  section: DisclosureSection | null;
  onOpenChange: (open: boolean) => void;
  info: DisclosureInfoState;
  saving: boolean;
  onSave: (nextInfo: DisclosureInfoState) => Promise<boolean>;
}

const SECTION_META: Record<
  DisclosureSection,
  { title: string; description: string }
> = {
  general: {
    title: "Edit General Information",
    description:
      "Update affiliation number, school code, and Principal details.",
  },
  staff: {
    title: "Edit Teaching Staff",
    description: "Update teacher counts, section ratio, and support personnel.",
  },
  infrastructure: {
    title: "Edit School Infrastructure",
    description: "Update campus area, rooms, facilities, and inspection video.",
  },
};

function toNumString(val?: number): string {
  return typeof val === "number" && !Number.isNaN(val) ? String(val) : "";
}

function parseOptionalNumber(raw: string): number | undefined {
  if (raw.trim() === "") return undefined;
  const num = Number(raw);
  return Number.isNaN(num) ? undefined : Math.max(0, num);
}

function toFormValues(info: DisclosureInfoState): DisclosureFormValues {
  return {
    general: {
      affiliationNo: info.general?.affiliationNo ?? "",
      schoolCode: info.general?.schoolCode ?? "",
      principalName: info.general?.principalName ?? "",
      principalQualification: info.general?.principalQualification ?? "",
    },
    staff: {
      totalTeachers: toNumString(info.staff?.totalTeachers),
      pgt: toNumString(info.staff?.pgt),
      tgt: toNumString(info.staff?.tgt),
      prt: toNumString(info.staff?.prt),
      teacherSectionRatio: info.staff?.teacherSectionRatio ?? "",
      specialEducator: info.staff?.specialEducator ?? "",
      counsellor: info.staff?.counsellor ?? "",
    },
    infrastructure: {
      campusAreaSqMtr: info.infrastructure?.campusAreaSqMtr ?? "",
      classroomsCount: info.infrastructure?.classroomsCount ?? "",
      labsCount: info.infrastructure?.labsCount ?? "",
      girlsToilets: toNumString(info.infrastructure?.girlsToilets),
      boysToilets: toNumString(info.infrastructure?.boysToilets),
      inspectionVideoUrl: info.infrastructure?.inspectionVideoUrl ?? "",
      internetFacility: Boolean(info.infrastructure?.internetFacility),
    },
  };
}

export function DisclosureInfoSheet({
  section,
  onOpenChange,
  info,
  saving,
  onSave,
}: DisclosureInfoSheetProps) {
  const schema = useMemo(() => buildDisclosureSchema(section), [section]);

  const { control, handleSubmit, reset } = useForm<DisclosureFormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: toFormValues(info),
  });

  useEffect(() => {
    if (section) {
      reset(toFormValues(info));
    }
  }, [section, info, reset]);

  async function onSubmit(values: DisclosureFormValues) {
    const nextInfo: DisclosureInfoState = {
      ...info,
      general: {
        ...info.general,
        ...values.general,
      },
      staff: {
        ...info.staff,
        totalTeachers: parseOptionalNumber(values.staff.totalTeachers),
        pgt: parseOptionalNumber(values.staff.pgt),
        tgt: parseOptionalNumber(values.staff.tgt),
        prt: parseOptionalNumber(values.staff.prt),
        teacherSectionRatio: values.staff.teacherSectionRatio,
        specialEducator: values.staff.specialEducator,
        counsellor: values.staff.counsellor,
      },
      infrastructure: {
        ...info.infrastructure,
        campusAreaSqMtr: values.infrastructure.campusAreaSqMtr,
        classroomsCount: values.infrastructure.classroomsCount,
        labsCount: values.infrastructure.labsCount,
        girlsToilets: parseOptionalNumber(values.infrastructure.girlsToilets),
        boysToilets: parseOptionalNumber(values.infrastructure.boysToilets),
        inspectionVideoUrl: values.infrastructure.inspectionVideoUrl,
        internetFacility: values.infrastructure.internetFacility,
      },
    };

    const ok = await onSave(nextInfo);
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
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>{meta?.title}</SheetTitle>
          <SheetDescription>{meta?.description}</SheetDescription>
        </SheetHeader>

        <form
          id="disclosure-section-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "general" && (
            <>
              <FormInput
                control={control}
                name="general.affiliationNo"
                label="Affiliation No."
                placeholder="e.g. 2130456"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="general.schoolCode"
                label="School Code"
                placeholder="e.g. 60123"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="general.principalName"
                label="Principal Name"
                placeholder="Full name"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="general.principalQualification"
                label="Principal Qualification"
                placeholder="e.g. M.Sc., B.Ed."
                disabled={saving}
              />
            </>
          )}

          {section === "staff" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <FormInput
                  control={control}
                  name="staff.totalTeachers"
                  label="Total Teachers"
                  type="number"
                  min={0}
                  placeholder="0"
                  disabled={saving}
                />

                <FormInput
                  control={control}
                  name="staff.pgt"
                  label="PGT Count"
                  type="number"
                  min={0}
                  placeholder="0"
                  disabled={saving}
                />

                <FormInput
                  control={control}
                  name="staff.tgt"
                  label="TGT Count"
                  type="number"
                  min={0}
                  placeholder="0"
                  disabled={saving}
                />

                <FormInput
                  control={control}
                  name="staff.prt"
                  label="PRT Count"
                  type="number"
                  min={0}
                  placeholder="0"
                  disabled={saving}
                />
              </div>

              <FormInput
                control={control}
                name="staff.teacherSectionRatio"
                label="Teacher-Section Ratio"
                placeholder="e.g. 1:1.5"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="staff.specialEducator"
                label="Special Educator"
                placeholder="Name or availability status"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="staff.counsellor"
                label="Counsellor & Wellness Teacher"
                placeholder="Name or availability status"
                disabled={saving}
              />
            </>
          )}

          {section === "infrastructure" && (
            <>
              <FormInput
                control={control}
                name="infrastructure.campusAreaSqMtr"
                label="Total Campus Area (sq mtr)"
                placeholder="e.g. 8500"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="infrastructure.classroomsCount"
                label="Classrooms (No. & Size)"
                placeholder="e.g. 32 rooms (500 sq ft each)"
                disabled={saving}
              />

              <FormInput
                control={control}
                name="infrastructure.labsCount"
                label="Labs (incl. Computer Lab)"
                placeholder="e.g. 5 labs (Physics, Chem, Bio, Math, CS)"
                disabled={saving}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormInput
                  control={control}
                  name="infrastructure.girlsToilets"
                  label="Girls Toilets"
                  type="number"
                  min={0}
                  placeholder="0"
                  disabled={saving}
                />

                <FormInput
                  control={control}
                  name="infrastructure.boysToilets"
                  label="Boys Toilets"
                  type="number"
                  min={0}
                  placeholder="0"
                  disabled={saving}
                />
              </div>

              <FormInput
                control={control}
                name="infrastructure.inspectionVideoUrl"
                label="YouTube Inspection Video URL"
                placeholder="https://youtube.com/watch?v=..."
                disabled={saving}
              />

              <Controller
                control={control}
                name="infrastructure.internetFacility"
                render={({ field }) => (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5">
                    <div className="space-y-0.5">
                      <p className="text-xs font-medium text-foreground">
                        Internet Facility Available
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Broadband / Wi-Fi active on campus
                      </p>
                    </div>
                    <Switch
                      checked={field.value}
                      disabled={saving}
                      onCheckedChange={field.onChange}
                    />
                  </div>
                )}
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
          <Button
            type="submit"
            form="disclosure-section-form"
            disabled={saving}
          >
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
