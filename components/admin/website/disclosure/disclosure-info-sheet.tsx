"use client";

import { useEffect } from "react";
import { Controller, type FieldErrors, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { disclosureInfoSchema } from "@/lib/validators";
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

const disclosureShape = disclosureInfoSchema.shape;

const disclosureFormSchema = z.object({
  general: disclosureShape.general.unwrap(),
  staff: disclosureShape.staff.unwrap().omit({ principalCount: true }),
  infrastructure: disclosureShape.infrastructure.unwrap(),
});

type DisclosureFormInput = z.input<typeof disclosureFormSchema>;
type DisclosureFormOutput = z.output<typeof disclosureFormSchema>;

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

function toNumString(val?: number | null): string {
  return typeof val === "number" && !Number.isNaN(val) ? String(val) : "";
}

function toFormValues(info: DisclosureInfoState): DisclosureFormInput {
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
  const { control, handleSubmit, reset } = useForm<
    DisclosureFormInput,
    unknown,
    DisclosureFormOutput
  >({
    resolver: zodResolver(disclosureFormSchema),
    mode: "onTouched",
    defaultValues: toFormValues(info),
  });

  useEffect(() => {
    if (section) {
      reset(toFormValues(info));
    }
  }, [section, info, reset]);

  async function onSubmit(values: DisclosureFormOutput) {
    const nextInfo: DisclosureInfoState = {
      ...info,
      general: {
        ...info.general,
        affiliationNo: values.general.affiliationNo ?? "",
        schoolCode: values.general.schoolCode ?? "",
        principalName: values.general.principalName ?? "",
        principalQualification: values.general.principalQualification ?? "",
      },
      staff: {
        ...info.staff,
        totalTeachers: values.staff.totalTeachers ?? undefined,
        pgt: values.staff.pgt ?? undefined,
        tgt: values.staff.tgt ?? undefined,
        prt: values.staff.prt ?? undefined,
        teacherSectionRatio: values.staff.teacherSectionRatio ?? "",
        specialEducator: values.staff.specialEducator ?? "",
        counsellor: values.staff.counsellor ?? "",
      },
      infrastructure: {
        ...info.infrastructure,
        campusAreaSqMtr: values.infrastructure.campusAreaSqMtr ?? "",
        classroomsCount: values.infrastructure.classroomsCount ?? "",
        labsCount: values.infrastructure.labsCount ?? "",
        girlsToilets: values.infrastructure.girlsToilets ?? undefined,
        boysToilets: values.infrastructure.boysToilets ?? undefined,
        inspectionVideoUrl: values.infrastructure.inspectionVideoUrl ?? "",
        internetFacility: Boolean(values.infrastructure.internetFacility),
      },
    };

    const ok = await onSave(nextInfo);
    if (ok) onOpenChange(false);
  }

  function onInvalid(errors: FieldErrors<DisclosureFormInput>) {
    if (!section) return;
    if (!(section in errors)) {
      toast.error(
        getFirstErrorMessage(errors) ||
          "Another disclosure section has invalid data. Please review and fix it.",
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
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>{meta?.title}</SheetTitle>
          <SheetDescription>{meta?.description}</SheetDescription>
        </SheetHeader>

        <form
          id="disclosure-section-form"
          onSubmit={handleSubmit(onSubmit, onInvalid)}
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
                      checked={Boolean(field.value)}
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
