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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField, MediaUpload, PageHeader } from "@/components/admin/shared";
import { useInstitutionContentSave } from "./use-institution-content";

type K12Content = NonNullable<InstitutionContent["k12"]>;

export function K12ContentForm({
  initialContent,
}: {
  initialContent: InstitutionContent;
}) {
  const [k12, setK12] = useState<K12Content>({
    boardName: initialContent.k12?.boardName ?? "",
    affiliationNumber: initialContent.k12?.affiliationNumber ?? "",
    curriculumOverview: initialContent.k12?.curriculumOverview ?? "",
    academicCalendarUrl: initialContent.k12?.academicCalendarUrl ?? "",
    examScheduleUrl: initialContent.k12?.examScheduleUrl ?? "",
    handbookUrl: initialContent.k12?.handbookUrl ?? "",
    reportCardNote: initialContent.k12?.reportCardNote ?? "",
    transportRoutes: initialContent.k12?.transportRoutes ?? [],
    facilities: initialContent.k12?.facilities ?? [],
    clubsAndHouses: initialContent.k12?.clubsAndHouses ?? [],
  });

  const { saving, saveSection } = useInstitutionContentSave(
    "k12",
    "Campus & academic info saved",
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await saveSection(k12);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus, Academics & Transport"
        description="Manage board affiliation, academic calendars, transport routes, facilities, and clubs."
        actions={
          <Button type="submit" form="k12-content-form" disabled={saving}>
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {saving ? "Saving..." : "Save Campus Info"}
          </Button>
        }
      />

      <form
        id="k12-content-form"
        onSubmit={handleSave}
        className="max-w-4xl space-y-6"
      >
        {/* Board Affiliation & Academic Links */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-sm font-semibold text-foreground">
              Board Affiliation, Academics &amp; Policies
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Board badges shown on your homepage hero alongside downloadable
              academic documents.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Board Name" htmlFor="k12-board">
                <Input
                  id="k12-board"
                  value={k12.boardName ?? ""}
                  onChange={(e) =>
                    setK12({ ...k12, boardName: e.target.value })
                  }
                  placeholder="e.g. CBSE / ICSE / UP Board"
                />
              </FormField>

              <FormField label="Affiliation Number" htmlFor="k12-aff">
                <Input
                  id="k12-aff"
                  value={k12.affiliationNumber ?? ""}
                  onChange={(e) =>
                    setK12({ ...k12, affiliationNumber: e.target.value })
                  }
                  placeholder="e.g. 2130456"
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Academic Calendar PDF">
                <MediaUpload
                  purpose="campus"
                  kind="pdf"
                  value={k12.academicCalendarUrl ?? ""}
                  onChange={(academicCalendarUrl) =>
                    setK12((prev) => ({ ...prev, academicCalendarUrl }))
                  }
                />
              </FormField>

              <FormField label="Exam Schedule PDF">
                <MediaUpload
                  purpose="campus"
                  kind="pdf"
                  value={k12.examScheduleUrl ?? ""}
                  onChange={(examScheduleUrl) =>
                    setK12((prev) => ({ ...prev, examScheduleUrl }))
                  }
                />
              </FormField>
            </div>

            <FormField label="School Policies / Handbook PDF">
              <MediaUpload
                purpose="campus"
                kind="pdf"
                value={k12.handbookUrl ?? ""}
                onChange={(handbookUrl) =>
                  setK12((prev) => ({ ...prev, handbookUrl }))
                }
              />
            </FormField>

            <FormField label="Curriculum Overview" htmlFor="k12-curriculum">
              <Textarea
                id="k12-curriculum"
                rows={3}
                value={k12.curriculumOverview ?? ""}
                onChange={(e) =>
                  setK12({ ...k12, curriculumOverview: e.target.value })
                }
                placeholder="Curriculum & subject overview..."
              />
            </FormField>

            <FormField
              label="Assessment & Report Card Note"
              htmlFor="k12-report"
            >
              <Textarea
                id="k12-report"
                rows={2}
                value={k12.reportCardNote ?? ""}
                onChange={(e) =>
                  setK12({ ...k12, reportCardNote: e.target.value })
                }
                placeholder="Results / Report card distribution & assessment note..."
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Transport Routes */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold text-foreground">
                Transport Routes
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                List bus routes, major stops, and pickup timings.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setK12({
                  ...k12,
                  transportRoutes: [
                    ...(k12.transportRoutes ?? []),
                    { routeName: "", stops: "", timing: "" },
                  ],
                })
              }
            >
              <Plus className="size-3.5" />
              Add Route
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {(k12.transportRoutes ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted/40 py-6 text-center text-xs text-muted-foreground">
                No transport routes added yet. Click &ldquo;Add Route&rdquo; to
                publish bus schedules.
              </p>
            ) : (
              (k12.transportRoutes ?? []).map((route, idx) => (
                <div
                  key={idx}
                  className="grid items-center gap-2 rounded-lg border border-border bg-surface-muted/30 p-2.5 sm:grid-cols-12"
                >
                  <Input
                    value={route.routeName}
                    onChange={(e) => {
                      const next = [...(k12.transportRoutes ?? [])];
                      next[idx] = { ...next[idx], routeName: e.target.value };
                      setK12({ ...k12, transportRoutes: next });
                    }}
                    placeholder="Route Name"
                    className="sm:col-span-3"
                  />
                  <Input
                    value={route.stops}
                    onChange={(e) => {
                      const next = [...(k12.transportRoutes ?? [])];
                      next[idx] = { ...next[idx], stops: e.target.value };
                      setK12({ ...k12, transportRoutes: next });
                    }}
                    placeholder="Major Stops"
                    className="sm:col-span-5"
                  />
                  <Input
                    value={route.timing ?? ""}
                    onChange={(e) => {
                      const next = [...(k12.transportRoutes ?? [])];
                      next[idx] = { ...next[idx], timing: e.target.value };
                      setK12({ ...k12, transportRoutes: next });
                    }}
                    placeholder="Timing"
                    className="sm:col-span-3"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove route"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setK12({
                          ...k12,
                          transportRoutes: (k12.transportRoutes ?? []).filter(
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

        {/* Facilities */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold text-foreground">
                Library, Labs, Sports &amp; Facilities
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Highlight key infrastructure available to students.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setK12({
                  ...k12,
                  facilities: [
                    ...(k12.facilities ?? []),
                    { name: "", description: "" },
                  ],
                })
              }
            >
              <Plus className="size-3.5" />
              Add Facility
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {(k12.facilities ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted/40 py-6 text-center text-xs text-muted-foreground">
                No facilities added yet. Click &ldquo;Add Facility&rdquo; to
                list labs, libraries, and sports grounds.
              </p>
            ) : (
              (k12.facilities ?? []).map((fac, idx) => (
                <div
                  key={idx}
                  className="grid items-center gap-2 rounded-lg border border-border bg-surface-muted/30 p-2.5 sm:grid-cols-12"
                >
                  <Input
                    value={fac.name}
                    onChange={(e) => {
                      const next = [...(k12.facilities ?? [])];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setK12({ ...k12, facilities: next });
                    }}
                    placeholder="Facility Name (e.g. Robotics Lab)"
                    className="sm:col-span-4"
                  />
                  <Input
                    value={fac.description ?? ""}
                    onChange={(e) => {
                      const next = [...(k12.facilities ?? [])];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setK12({ ...k12, facilities: next });
                    }}
                    placeholder="Short description"
                    className="sm:col-span-7"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove facility"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setK12({
                          ...k12,
                          facilities: (k12.facilities ?? []).filter(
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

        {/* Clubs & Houses */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold text-foreground">
                Clubs, Houses &amp; Extracurriculars
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Showcase student houses, hobby clubs, and co-curricular
                activities.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setK12({
                  ...k12,
                  clubsAndHouses: [
                    ...(k12.clubsAndHouses ?? []),
                    { name: "", type: "club", description: "" },
                  ],
                })
              }
            >
              <Plus className="size-3.5" />
              Add Item
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {(k12.clubsAndHouses ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted/40 py-6 text-center text-xs text-muted-foreground">
                No clubs or houses added yet. Click &ldquo;Add Item&rdquo; to
                get started.
              </p>
            ) : (
              (k12.clubsAndHouses ?? []).map((item, idx) => (
                <div
                  key={idx}
                  className="grid items-center gap-2 rounded-lg border border-border bg-surface-muted/30 p-2.5 sm:grid-cols-12"
                >
                  <Input
                    value={item.name}
                    onChange={(e) => {
                      const next = [...(k12.clubsAndHouses ?? [])];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setK12({ ...k12, clubsAndHouses: next });
                    }}
                    placeholder="Name (e.g. Tagore House / Eco Club)"
                    className="sm:col-span-4"
                  />
                  <div className="sm:col-span-2">
                    <Select
                      value={item.type}
                      onValueChange={(val) => {
                        if (!val) return;
                        const next = [...(k12.clubsAndHouses ?? [])];
                        next[idx] = {
                          ...next[idx],
                          type: val as "club" | "house" | "activity",
                        };
                        setK12({ ...k12, clubsAndHouses: next });
                      }}
                    >
                      <SelectTrigger className="h-9 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="club">Club</SelectItem>
                        <SelectItem value="house">House</SelectItem>
                        <SelectItem value="activity">Activity</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Input
                    value={item.description ?? ""}
                    onChange={(e) => {
                      const next = [...(k12.clubsAndHouses ?? [])];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setK12({ ...k12, clubsAndHouses: next });
                    }}
                    placeholder="Short description"
                    className="sm:col-span-5"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove item"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setK12({
                          ...k12,
                          clubsAndHouses: (k12.clubsAndHouses ?? []).filter(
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

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {saving ? "Saving..." : "Save Campus Info"}
          </Button>
        </div>
      </form>
    </div>
  );
}