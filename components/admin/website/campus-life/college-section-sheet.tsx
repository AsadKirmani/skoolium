"use client";

import { useEffect, useMemo } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Trash2 } from "lucide-react";
import type { InstitutionContent } from "@/types/school";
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

export type CollegeContent = NonNullable<InstitutionContent["college"]>;
export type CollegeSection =
  "affiliation" | "placements" | "committees" | "accreditation";

const requiredUrl = z
  .string()
  .trim()
  .min(1, "Enter PDF URL")
  .refine(
    (val) => val.startsWith("/") || /^https?:\/\/.+/i.test(val),
    "Enter a valid URL starting with https://",
  );

const statSchema = z.object({
  label: z.string().trim().min(1, "Enter metric label").max(80),
  value: z.string().trim().min(1, "Enter value").max(40),
});

const looseStatSchema = z.object({
  label: z.string(),
  value: z.string(),
});

const committeeSchema = z.object({
  name: z.string().trim().min(2, "Enter committee name").max(100),
  contactOrUrl: z.string().trim().max(200),
  description: z.string().trim().max(300),
});

const looseCommitteeSchema = z.object({
  name: z.string(),
  contactOrUrl: z.string(),
  description: z.string(),
});

const docSchema = z.object({
  title: z.string().trim().min(2, "Enter document title").max(120),
  fileUrl: requiredUrl,
});

const looseDocSchema = z.object({
  title: z.string(),
  fileUrl: z.string(),
});

function buildCollegeSchema(section: CollegeSection | null) {
  return z.object({
    affiliationDetails: z.string().trim().max(200, "Text is too long"),
    naacGrade: z.string().trim().max(20, "Grade is too long"),
    nirfRank: z.string().trim().max(40, "Rank is too long"),
    prospectusUrl: z.string().trim(),
    academicCalendarUrl: z.string().trim(),
    scholarshipInfo: z.string().trim().max(2000, "Text is too long"),
    placementOverview: z.string().trim().max(2000, "Text is too long"),
    recruitersText: z.string().trim().max(1000, "Recruiters list is too long"),
    placementStats: z.array(
      section === "placements" ? statSchema : looseStatSchema,
    ),
    committees: z.array(
      section === "committees" ? committeeSchema : looseCommitteeSchema,
    ),
    accreditationDocs: z.array(
      section === "accreditation" ? docSchema : looseDocSchema,
    ),
  });
}

type CollegeFormValues = z.infer<ReturnType<typeof buildCollegeSchema>>;

interface CollegeSectionSheetProps {
  section: CollegeSection | null;
  onOpenChange: (open: boolean) => void;
  data: CollegeContent;
  saving: boolean;
  onSave: (nextData: CollegeContent) => Promise<boolean>;
}

const SECTION_META: Record<
  CollegeSection,
  { title: string; description: string }
> = {
  affiliation: {
    title: "Edit Affiliation & Prospectus",
    description:
      "Update university recognition, NAAC/NIRF grades, brochure PDFs, and scholarships.",
  },
  placements: {
    title: "Edit Placements & Recruiters",
    description:
      "Update placement highlights, hiring companies, and headline salary metrics.",
  },
  committees: {
    title: "Edit Statutory Committees",
    description:
      "Manage Anti-Ragging, Grievance Redressal, and student welfare cells.",
  },
  accreditation: {
    title: "Edit NAAC / NIRF Disclosures",
    description:
      "Manage public accreditation PDFs, SSR reports, and IQAC links.",
  },
};

function toFormValues(data: CollegeContent): CollegeFormValues {
  return {
    affiliationDetails: data.affiliationDetails ?? "",
    naacGrade: data.naacGrade ?? "",
    nirfRank: data.nirfRank ?? "",
    prospectusUrl: data.prospectusUrl ?? "",
    academicCalendarUrl: data.academicCalendarUrl ?? "",
    scholarshipInfo: data.scholarshipInfo ?? "",
    placementOverview: data.placementOverview ?? "",
    recruitersText: (data.topRecruiters ?? []).join(", "),
    placementStats: (data.placementStats ?? []).map((s) => ({
      label: s.label ?? "",
      value: s.value ?? "",
    })),
    committees: (data.committees ?? []).map((c) => ({
      name: c.name ?? "",
      contactOrUrl: c.contactOrUrl ?? "",
      description: c.description ?? "",
    })),
    accreditationDocs: (data.accreditationDocs ?? []).map((d) => ({
      title: d.title ?? "",
      fileUrl: d.fileUrl ?? "",
    })),
  };
}

export function CollegeSectionSheet({
  section,
  onOpenChange,
  data,
  saving,
  onSave,
}: CollegeSectionSheetProps) {
  const schema = useMemo(() => buildCollegeSchema(section), [section]);

  const { control, handleSubmit, reset } = useForm<CollegeFormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: toFormValues(data),
  });

  const statArray = useFieldArray({ control, name: "placementStats" });
  const committeeArray = useFieldArray({ control, name: "committees" });
  const docArray = useFieldArray({ control, name: "accreditationDocs" });

  useEffect(() => {
    if (section) reset(toFormValues(data));
  }, [section, data, reset]);

  async function onSubmit(values: CollegeFormValues) {
    const payload: CollegeContent = {
      ...data,
      affiliationDetails: values.affiliationDetails,
      naacGrade: values.naacGrade,
      nirfRank: values.nirfRank,
      prospectusUrl: values.prospectusUrl,
      academicCalendarUrl: values.academicCalendarUrl,
      scholarshipInfo: values.scholarshipInfo,
      placementOverview: values.placementOverview,
      topRecruiters:
        section === "placements"
          ? values.recruitersText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : data.topRecruiters,
      placementStats: values.placementStats,
      committees: values.committees,
      accreditationDocs: values.accreditationDocs,
    };

    const ok = await onSave(payload);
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
          id="college-section-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "affiliation" && (
            <>
              <FormInput
                control={control}
                name="affiliationDetails"
                label="University Affiliation / UGC Recognition"
                placeholder="e.g. Affiliated to Savitribai Phule Pune University"
                disabled={saving}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name="naacGrade"
                  label="NAAC Grade"
                  placeholder="e.g. A+"
                  disabled={saving}
                />

                <FormInput
                  control={control}
                  name="nirfRank"
                  label="NIRF Ranking"
                  placeholder="Optional (e.g. Top 100)"
                  disabled={saving}
                />
              </div>

              <FormMediaUpload
                control={control}
                name="prospectusUrl"
                label="Prospectus / Brochure PDF"
                purpose="campus"
                kind="pdf"
                disabled={saving}
              />

              <FormMediaUpload
                control={control}
                name="academicCalendarUrl"
                label="Academic Calendar PDF"
                purpose="campus"
                kind="pdf"
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="scholarshipInfo"
                label="Scholarship & Financial Aid"
                rows={3}
                placeholder="Merit scholarships, government schemes, and aid details..."
                disabled={saving}
              />
            </>
          )}

          {section === "placements" && (
            <>
              <FormTextarea
                control={control}
                name="placementOverview"
                label="Placement Cell Overview"
                rows={3}
                placeholder="Placement cell & internship overview..."
                disabled={saving}
              />

              <FormInput
                control={control}
                name="recruitersText"
                label="Top Recruiters"
                hint="Comma-separated list of hiring companies"
                placeholder="e.g. TCS, Infosys, Wipro, Deloitte"
                disabled={saving}
              />

              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">
                    Placement highlights
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    onClick={() => statArray.append({ label: "", value: "" })}
                  >
                    Add Stat
                  </Button>
                </div>

                {statArray.fields.map((field, idx) => (
                  <div
                    key={field.id}
                    className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Stat #{idx + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Remove stat"
                        disabled={saving}
                        className="text-error hover:bg-error-subtle hover:text-error"
                        onClick={() => statArray.remove(idx)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <FormInput
                        control={control}
                        name={`placementStats.${idx}.label`}
                        label="Metric"
                        placeholder="e.g. Highest Package"
                        required
                        disabled={saving}
                        fieldClassName="sm:col-span-2"
                      />
                      <FormInput
                        control={control}
                        name={`placementStats.${idx}.value`}
                        label="Value"
                        placeholder="14 LPA"
                        required
                        disabled={saving}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {section === "committees" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Statutory cells &amp; helplines
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    committeeArray.append({
                      name: "",
                      contactOrUrl: "",
                      description: "",
                    })
                  }
                >
                  Add Committee
                </Button>
              </div>

              {committeeArray.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Committee #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove committee"
                      disabled={saving}
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() => committeeArray.remove(idx)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <FormInput
                    control={control}
                    name={`committees.${idx}.name`}
                    label="Committee Name"
                    placeholder="e.g. Anti-Ragging Cell"
                    required
                    disabled={saving}
                  />

                  <FormInput
                    control={control}
                    name={`committees.${idx}.contactOrUrl`}
                    label="Helpline / Email / PDF URL"
                    placeholder="Helpline number, email, or link"
                    disabled={saving}
                  />

                  <FormInput
                    control={control}
                    name={`committees.${idx}.description`}
                    label="Brief Details"
                    placeholder="Short note"
                    disabled={saving}
                  />
                </div>
              ))}
            </div>
          )}

          {section === "accreditation" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Accreditation &amp; disclosure PDFs
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() => docArray.append({ title: "", fileUrl: "" })}
                >
                  Add Document
                </Button>
              </div>

              {docArray.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Document #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove document"
                      disabled={saving}
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() => docArray.remove(idx)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <FormInput
                    control={control}
                    name={`accreditationDocs.${idx}.title`}
                    label="Document Title"
                    placeholder="e.g. NAAC SSR Report"
                    required
                    disabled={saving}
                  />

                  <FormInput
                    control={control}
                    name={`accreditationDocs.${idx}.fileUrl`}
                    label="PDF URL"
                    placeholder="https://..."
                    required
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
          <Button type="submit" form="college-section-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
