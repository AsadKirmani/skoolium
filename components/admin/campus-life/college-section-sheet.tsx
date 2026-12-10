"use client";

import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import type { InstitutionContent } from "@/types/school";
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

export type CollegeContent = NonNullable<InstitutionContent["college"]>;
export type CollegeSection =
  | "affiliation"
  | "placements"
  | "committees"
  | "accreditation";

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

export function CollegeSectionSheet({
  section,
  onOpenChange,
  data,
  saving,
  onSave,
}: CollegeSectionSheetProps) {
  const [draft, setDraft] = useState<CollegeContent>(data);
  const [recruitersText, setRecruitersText] = useState("");

  useEffect(() => {
    if (section) {
      setDraft(data);
      setRecruitersText((data.topRecruiters ?? []).join(", "));
    }
  }, [section, data]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: CollegeContent =
      section === "placements"
        ? {
            ...draft,
            topRecruiters: recruitersText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          }
        : draft;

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
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "affiliation" && (
            <>
              <FormField
                label="University Affiliation / UGC Recognition"
                htmlFor="col-aff"
              >
                <Input
                  id="col-aff"
                  value={draft.affiliationDetails ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, affiliationDetails: e.target.value })
                  }
                  placeholder="e.g. Affiliated to Savitribai Phule Pune University"
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="NAAC Grade" htmlFor="col-naac">
                  <Input
                    id="col-naac"
                    value={draft.naacGrade ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, naacGrade: e.target.value })
                    }
                    placeholder="e.g. A+"
                  />
                </FormField>

                <FormField label="NIRF Ranking" htmlFor="col-nirf">
                  <Input
                    id="col-nirf"
                    value={draft.nirfRank ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, nirfRank: e.target.value })
                    }
                    placeholder="Optional (e.g. Top 100)"
                  />
                </FormField>
              </div>

              <FormField label="Prospectus / Brochure PDF">
                <MediaUpload
                  purpose="campus"
                  kind="pdf"
                  value={draft.prospectusUrl ?? ""}
                  onChange={(prospectusUrl) =>
                    setDraft((prev) => ({ ...prev, prospectusUrl }))
                  }
                />
              </FormField>

              <FormField label="Academic Calendar PDF">
                <MediaUpload
                  purpose="campus"
                  kind="pdf"
                  value={draft.academicCalendarUrl ?? ""}
                  onChange={(academicCalendarUrl) =>
                    setDraft((prev) => ({ ...prev, academicCalendarUrl }))
                  }
                />
              </FormField>

              <FormField
                label="Scholarship & Financial Aid"
                htmlFor="col-scholar"
              >
                <Textarea
                  id="col-scholar"
                  rows={3}
                  value={draft.scholarshipInfo ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, scholarshipInfo: e.target.value })
                  }
                  placeholder="Merit scholarships, government schemes, and aid details..."
                />
              </FormField>
            </>
          )}

          {section === "placements" && (
            <>
              <FormField label="Placement Cell Overview" htmlFor="col-place">
                <Textarea
                  id="col-place"
                  rows={3}
                  value={draft.placementOverview ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, placementOverview: e.target.value })
                  }
                  placeholder="Placement cell & internship overview..."
                />
              </FormField>

              <FormField
                label="Top Recruiters"
                htmlFor="col-recruiters"
                hint="Comma-separated list of hiring companies"
              >
                <Input
                  id="col-recruiters"
                  value={recruitersText}
                  onChange={(e) => setRecruitersText(e.target.value)}
                  placeholder="e.g. TCS, Infosys, Wipro, Deloitte"
                />
              </FormField>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">
                    Placement highlights
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        placementStats: [
                          ...(draft.placementStats ?? []),
                          { label: "", value: "" },
                        ],
                      })
                    }
                  >
                    Add Stat
                  </Button>
                </div>

                {(draft.placementStats ?? []).map((stat, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-lg border border-border bg-surface-muted/40 p-2.5"
                  >
                    <Input
                      value={stat.label}
                      onChange={(e) => {
                        const next = [...(draft.placementStats ?? [])];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setDraft({ ...draft, placementStats: next });
                      }}
                      placeholder="Metric (e.g. Highest Package)"
                    />
                    <Input
                      value={stat.value}
                      onChange={(e) => {
                        const next = [...(draft.placementStats ?? [])];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setDraft({ ...draft, placementStats: next });
                      }}
                      placeholder="14 LPA"
                      className="w-32 shrink-0"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove stat"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          placementStats: (draft.placementStats ?? []).filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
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
                  onClick={() =>
                    setDraft({
                      ...draft,
                      committees: [
                        ...(draft.committees ?? []),
                        { name: "", contactOrUrl: "", description: "" },
                      ],
                    })
                  }
                >
                  Add Committee
                </Button>
              </div>

              {(draft.committees ?? []).map((c, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={c.name}
                      onChange={(e) => {
                        const next = [...(draft.committees ?? [])];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setDraft({ ...draft, committees: next });
                      }}
                      placeholder="Committee Name"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove committee"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          committees: (draft.committees ?? []).filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <Input
                    value={c.contactOrUrl ?? ""}
                    onChange={(e) => {
                      const next = [...(draft.committees ?? [])];
                      next[idx] = {
                        ...next[idx],
                        contactOrUrl: e.target.value,
                      };
                      setDraft({ ...draft, committees: next });
                    }}
                    placeholder="Helpline / Email / PDF URL"
                  />
                  <Input
                    value={c.description ?? ""}
                    onChange={(e) => {
                      const next = [...(draft.committees ?? [])];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setDraft({ ...draft, committees: next });
                    }}
                    placeholder="Brief details"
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
                  onClick={() =>
                    setDraft({
                      ...draft,
                      accreditationDocs: [
                        ...(draft.accreditationDocs ?? []),
                        { title: "", fileUrl: "" },
                      ],
                    })
                  }
                >
                  Add Document
                </Button>
              </div>

              {(draft.accreditationDocs ?? []).map((doc, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={doc.title}
                      onChange={(e) => {
                        const next = [...(draft.accreditationDocs ?? [])];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setDraft({ ...draft, accreditationDocs: next });
                      }}
                      placeholder="Document Title (e.g. NAAC SSR Report)"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove document"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          accreditationDocs: (
                            draft.accreditationDocs ?? []
                          ).filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <Input
                    value={doc.fileUrl}
                    onChange={(e) => {
                      const next = [...(draft.accreditationDocs ?? [])];
                      next[idx] = { ...next[idx], fileUrl: e.target.value };
                      setDraft({ ...draft, accreditationDocs: next });
                    }}
                    placeholder="PDF URL (https://...)"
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