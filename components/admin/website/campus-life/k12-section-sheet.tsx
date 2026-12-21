"use client";

import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import type { InstitutionContent } from "@/types/school";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

export type K12Content = NonNullable<InstitutionContent["k12"]>;
export type K12Section = "academics" | "transport" | "facilities" | "clubs";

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
      description: "List libraries, labs, sports infrastructure, and amenities.",
    },
    clubs: {
      title: "Edit Clubs, Houses & Activities",
      description: "Manage student houses, clubs, and co-curricular societies.",
    },
  };

export function K12SectionSheet({
  section,
  onOpenChange,
  data,
  saving,
  onSave,
}: K12SectionSheetProps) {
  const [draft, setDraft] = useState<K12Content>(data);

  useEffect(() => {
    if (section) setDraft(data);
  }, [section, data]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSave(draft);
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
          id="k12-section-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "academics" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Board Name" htmlFor="k12-board">
                  <Input
                    id="k12-board"
                    value={draft.boardName ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, boardName: e.target.value })
                    }
                    placeholder="e.g. CBSE / ICSE / UP Board"
                  />
                </FormField>

                <FormField label="Affiliation Number" htmlFor="k12-aff">
                  <Input
                    id="k12-aff"
                    value={draft.affiliationNumber ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, affiliationNumber: e.target.value })
                    }
                    placeholder="e.g. 2130456"
                  />
                </FormField>
              </div>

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

              <FormField label="Exam Schedule PDF">
                <MediaUpload
                  purpose="campus"
                  kind="pdf"
                  value={draft.examScheduleUrl ?? ""}
                  onChange={(examScheduleUrl) =>
                    setDraft((prev) => ({ ...prev, examScheduleUrl }))
                  }
                />
              </FormField>

              <FormField label="School Policies / Handbook PDF">
                <MediaUpload
                  purpose="campus"
                  kind="pdf"
                  value={draft.handbookUrl ?? ""}
                  onChange={(handbookUrl) =>
                    setDraft((prev) => ({ ...prev, handbookUrl }))
                  }
                />
              </FormField>

              <FormField label="Curriculum Overview" htmlFor="k12-curr">
                <Textarea
                  id="k12-curr"
                  rows={3}
                  value={draft.curriculumOverview ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, curriculumOverview: e.target.value })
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
                  value={draft.reportCardNote ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, reportCardNote: e.target.value })
                  }
                  placeholder="Results / report card distribution note..."
                />
              </FormField>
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
                  onClick={() =>
                    setDraft({
                      ...draft,
                      transportRoutes: [
                        ...(draft.transportRoutes ?? []),
                        { routeName: "", stops: "", timing: "" },
                      ],
                    })
                  }
                >
                  Add Route
                </Button>
              </div>

              {(draft.transportRoutes ?? []).map((route, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={route.routeName}
                      onChange={(e) => {
                        const next = [...(draft.transportRoutes ?? [])];
                        next[idx] = { ...next[idx], routeName: e.target.value };
                        setDraft({ ...draft, transportRoutes: next });
                      }}
                      placeholder="Route Name (e.g. Route 1)"
                    />
                    <Input
                      value={route.timing ?? ""}
                      onChange={(e) => {
                        const next = [...(draft.transportRoutes ?? [])];
                        next[idx] = { ...next[idx], timing: e.target.value };
                        setDraft({ ...draft, transportRoutes: next });
                      }}
                      placeholder="Timing (e.g. 7:15 AM)"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove route"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          transportRoutes: (draft.transportRoutes ?? []).filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <Input
                    value={route.stops}
                    onChange={(e) => {
                      const next = [...(draft.transportRoutes ?? [])];
                      next[idx] = { ...next[idx], stops: e.target.value };
                      setDraft({ ...draft, transportRoutes: next });
                    }}
                    placeholder="Major Stops (comma-separated)"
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
                  onClick={() =>
                    setDraft({
                      ...draft,
                      facilities: [
                        ...(draft.facilities ?? []),
                        { name: "", description: "" },
                      ],
                    })
                  }
                >
                  Add Facility
                </Button>
              </div>

              {(draft.facilities ?? []).map((fac, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={fac.name}
                      onChange={(e) => {
                        const next = [...(draft.facilities ?? [])];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setDraft({ ...draft, facilities: next });
                      }}
                      placeholder="Facility Name (e.g. Robotics Lab)"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove facility"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          facilities: (draft.facilities ?? []).filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <Input
                    value={fac.description ?? ""}
                    onChange={(e) => {
                      const next = [...(draft.facilities ?? [])];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setDraft({ ...draft, facilities: next });
                    }}
                    placeholder="Short description"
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
                  onClick={() =>
                    setDraft({
                      ...draft,
                      clubsAndHouses: [
                        ...(draft.clubsAndHouses ?? []),
                        { name: "", type: "club", description: "" },
                      ],
                    })
                  }
                >
                  Add Item
                </Button>
              </div>

              {(draft.clubsAndHouses ?? []).map((item, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={item.name}
                      onChange={(e) => {
                        const next = [...(draft.clubsAndHouses ?? [])];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setDraft({ ...draft, clubsAndHouses: next });
                      }}
                      placeholder="Name (e.g. Tagore House / Eco Club)"
                    />
                    <div className="w-32 shrink-0">
                      <Select
                        value={item.type}
                        onValueChange={(val) => {
                          if (!val) return;
                          const next = [...(draft.clubsAndHouses ?? [])];
                          next[idx] = {
                            ...next[idx],
                            type: val as "club" | "house" | "activity",
                          };
                          setDraft({ ...draft, clubsAndHouses: next });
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
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove item"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          clubsAndHouses: (draft.clubsAndHouses ?? []).filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <Input
                    value={item.description ?? ""}
                    onChange={(e) => {
                      const next = [...(draft.clubsAndHouses ?? [])];
                      next[idx] = {
                        ...next[idx],
                        description: e.target.value,
                      };
                      setDraft({ ...draft, clubsAndHouses: next });
                    }}
                    placeholder="Short description"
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