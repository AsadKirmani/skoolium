"use client";

import { useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { InstitutionContent } from "@/types/school";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField, MediaUpload, PageHeader } from "@/components/admin/shared";
import { useInstitutionContentSave } from "./use-institution-content";

type CollegeContent = NonNullable<InstitutionContent["college"]>;

export function CollegeContentForm({
  initialContent,
}: {
  initialContent: InstitutionContent;
}) {
  const [data, setData] = useState<CollegeContent>({
    affiliationDetails: initialContent.college?.affiliationDetails ?? "",
    naacGrade: initialContent.college?.naacGrade ?? "",
    nirfRank: initialContent.college?.nirfRank ?? "",
    prospectusUrl: initialContent.college?.prospectusUrl ?? "",
    academicCalendarUrl: initialContent.college?.academicCalendarUrl ?? "",
    placementOverview: initialContent.college?.placementOverview ?? "",
    scholarshipInfo: initialContent.college?.scholarshipInfo ?? "",
    placementStats: initialContent.college?.placementStats ?? [],
    topRecruiters: initialContent.college?.topRecruiters ?? [],
    facilities: initialContent.college?.facilities ?? [],
    researchHighlights: initialContent.college?.researchHighlights ?? [],
    clubsAndSocieties: initialContent.college?.clubsAndSocieties ?? [],
    committees: initialContent.college?.committees ?? [],
    accreditationDocs: initialContent.college?.accreditationDocs ?? [],
  });

  const [recruitersText, setRecruitersText] = useState(
    (initialContent.college?.topRecruiters ?? []).join(", "),
  );

  const { saving, saveSection } = useInstitutionContentSave(
    "college",
    "College info saved",
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: CollegeContent = {
      ...data,
      topRecruiters: recruitersText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    await saveSection(payload);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Placements, NAAC & Statutory Info"
        description="Manage university affiliation, placements, recruiters, scholarships, committees, and NAAC/NIRF disclosures."
        actions={
          <Button type="submit" form="college-content-form" disabled={saving}>
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {saving ? "Saving..." : "Save College Info"}
          </Button>
        }
      />

      <form
        id="college-content-form"
        onSubmit={handleSave}
        className="max-w-4xl space-y-6"
      >
        {/* Affiliation, NAAC/NIRF & Prospectus */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-sm font-semibold text-foreground">
              Affiliation, Accreditation &amp; Prospectus
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              University recognition, NAAC/NIRF badges, prospectus PDF, and
              scholarship highlights.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <FormField
              label="University Affiliation / UGC Recognition"
              htmlFor="col-affiliation"
            >
              <Input
                id="col-affiliation"
                value={data.affiliationDetails ?? ""}
                onChange={(e) =>
                  setData({ ...data, affiliationDetails: e.target.value })
                }
                placeholder="e.g. Affiliated to Savitribai Phule Pune University (UGC 2(f) & 12(B))"
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="NAAC Grade" htmlFor="col-naac">
                <Input
                  id="col-naac"
                  value={data.naacGrade ?? ""}
                  onChange={(e) =>
                    setData({ ...data, naacGrade: e.target.value })
                  }
                  placeholder="e.g. A+"
                />
              </FormField>

              <FormField label="NIRF Ranking" htmlFor="col-nirf">
                <Input
                  id="col-nirf"
                  value={data.nirfRank ?? ""}
                  onChange={(e) =>
                    setData({ ...data, nirfRank: e.target.value })
                  }
                  placeholder="Optional (e.g. Top 100 Colleges)"
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Prospectus / Brochure PDF">
                <MediaUpload
                  purpose="campus"
                  kind="pdf"
                  value={data.prospectusUrl ?? ""}
                  onChange={(prospectusUrl) =>
                    setData((prev) => ({ ...prev, prospectusUrl }))
                  }
                />
              </FormField>

              <FormField label="Academic Calendar PDF">
                <MediaUpload
                  purpose="campus"
                  kind="pdf"
                  value={data.academicCalendarUrl ?? ""}
                  onChange={(academicCalendarUrl) =>
                    setData((prev) => ({ ...prev, academicCalendarUrl }))
                  }
                />
              </FormField>
            </div>

            <FormField
              label="Scholarship & Financial Aid"
              htmlFor="col-scholarship"
            >
              <Textarea
                id="col-scholarship"
                rows={2}
                value={data.scholarshipInfo ?? ""}
                onChange={(e) =>
                  setData({ ...data, scholarshipInfo: e.target.value })
                }
                placeholder="Merit scholarships, government schemes, and financial aid details..."
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Placements & Recruiters */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold text-foreground">
                Placements, Internships &amp; Recruiters
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Placement stats appear as highlight cards on your college
                homepage.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setData({
                  ...data,
                  placementStats: [
                    ...(data.placementStats ?? []),
                    { label: "", value: "" },
                  ],
                })
              }
            >
              <Plus className="size-3.5" />
              Add Stat
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <FormField label="Placement Cell Overview" htmlFor="col-placement">
              <Textarea
                id="col-placement"
                rows={2}
                value={data.placementOverview ?? ""}
                onChange={(e) =>
                  setData({ ...data, placementOverview: e.target.value })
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

            {(data.placementStats ?? []).length > 0 && (
              <div className="space-y-2.5">
                {(data.placementStats ?? []).map((stat, idx) => (
                  <div
                    key={idx}
                    className="grid items-center gap-2 rounded-lg border border-border bg-surface-muted/30 p-2.5 sm:grid-cols-12"
                  >
                    <Input
                      value={stat.label}
                      onChange={(e) => {
                        const next = [...(data.placementStats ?? [])];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setData({ ...data, placementStats: next });
                      }}
                      placeholder="Metric (e.g. Highest Package)"
                      className="sm:col-span-6"
                    />
                    <Input
                      value={stat.value}
                      onChange={(e) => {
                        const next = [...(data.placementStats ?? [])];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setData({ ...data, placementStats: next });
                      }}
                      placeholder="Value (e.g. 14 LPA)"
                      className="sm:col-span-5"
                    />
                    <div className="flex justify-end sm:col-span-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Remove stat"
                        className="text-error hover:bg-error-subtle hover:text-error"
                        onClick={() =>
                          setData({
                            ...data,
                            placementStats: (data.placementStats ?? []).filter(
                              (_, i) => i !== idx,
                            ),
                          })
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Statutory Committees */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold text-foreground">
                Anti-Ragging, Grievance &amp; Statutory Committees
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Mandatory UGC/AICTE student welfare cells and helplines.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setData({
                  ...data,
                  committees: [
                    ...(data.committees ?? []),
                    { name: "", contactOrUrl: "", description: "" },
                  ],
                })
              }
            >
              <Plus className="size-3.5" />
              Add Committee
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {(data.committees ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted/40 py-6 text-center text-xs text-muted-foreground">
                No statutory committees listed yet. Click &ldquo;Add
                Committee&rdquo; to publish details.
              </p>
            ) : (
              (data.committees ?? []).map((c, idx) => (
                <div
                  key={idx}
                  className="grid items-center gap-2 rounded-lg border border-border bg-surface-muted/30 p-2.5 sm:grid-cols-12"
                >
                  <Input
                    value={c.name}
                    onChange={(e) => {
                      const next = [...(data.committees ?? [])];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setData({ ...data, committees: next });
                    }}
                    placeholder="Committee Name"
                    className="sm:col-span-4"
                  />
                  <Input
                    value={c.contactOrUrl ?? ""}
                    onChange={(e) => {
                      const next = [...(data.committees ?? [])];
                      next[idx] = {
                        ...next[idx],
                        contactOrUrl: e.target.value,
                      };
                      setData({ ...data, committees: next });
                    }}
                    placeholder="Helpline / Email / PDF URL"
                    className="sm:col-span-3"
                  />
                  <Input
                    value={c.description ?? ""}
                    onChange={(e) => {
                      const next = [...(data.committees ?? [])];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setData({ ...data, committees: next });
                    }}
                    placeholder="Details"
                    className="sm:col-span-4"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove committee"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setData({
                          ...data,
                          committees: (data.committees ?? []).filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* NAAC / NIRF Disclosures */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold text-foreground">
                NAAC / NIRF &amp; Accreditation Disclosures
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Public links to SSR reports, IQAC minutes, and NIRF submissions.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setData({
                  ...data,
                  accreditationDocs: [
                    ...(data.accreditationDocs ?? []),
                    { title: "", fileUrl: "" },
                  ],
                })
              }
            >
              <Plus className="size-3.5" />
              Add Document
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {(data.accreditationDocs ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted/40 py-6 text-center text-xs text-muted-foreground">
                No accreditation documents added yet. Click &ldquo;Add
                Document&rdquo; to attach reports.
              </p>
            ) : (
              (data.accreditationDocs ?? []).map((doc, idx) => (
                <div
                  key={idx}
                  className="grid items-center gap-2 rounded-lg border border-border bg-surface-muted/30 p-2.5 sm:grid-cols-12"
                >
                  <Input
                    value={doc.title}
                    onChange={(e) => {
                      const next = [...(data.accreditationDocs ?? [])];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setData({ ...data, accreditationDocs: next });
                    }}
                    placeholder="Document Title (e.g. NAAC SSR Report)"
                    className="sm:col-span-5"
                  />
                  <Input
                    value={doc.fileUrl}
                    onChange={(e) => {
                      const next = [...(data.accreditationDocs ?? [])];
                      next[idx] = { ...next[idx], fileUrl: e.target.value };
                      setData({ ...data, accreditationDocs: next });
                    }}
                    placeholder="PDF URL (https://...)"
                    className="sm:col-span-6"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove document"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setData({
                          ...data,
                          accreditationDocs: (
                            data.accreditationDocs ?? []
                          ).filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {saving ? "Saving..." : "Save College Info"}
          </Button>
        </div>
      </form>
    </div>
  );
}