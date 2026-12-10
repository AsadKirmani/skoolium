"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { FormField } from "@/components/admin/shared";
import type { DisclosureInfoState, DisclosureSection } from "./types";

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
    description: "Update affiliation number, school code, and Principal details.",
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

function parseOptionalNumber(raw: string): number | undefined {
  if (raw.trim() === "") return undefined;
  const num = Number(raw);
  return Number.isNaN(num) ? undefined : Math.max(0, num);
}

export function DisclosureInfoSheet({
  section,
  onOpenChange,
  info,
  saving,
  onSave,
}: DisclosureInfoSheetProps) {
  const [draft, setDraft] = useState<DisclosureInfoState>(info);

  useEffect(() => {
    if (section) {
      setDraft(info);
    }
  }, [section, info]);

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
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>{meta?.title}</SheetTitle>
          <SheetDescription>{meta?.description}</SheetDescription>
        </SheetHeader>

        <form
          id="disclosure-section-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "general" && (
            <>
              <FormField label="Affiliation No." htmlFor="disc-aff">
                <Input
                  id="disc-aff"
                  value={draft.general?.affiliationNo ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      general: {
                        ...draft.general,
                        affiliationNo: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. 2130456"
                />
              </FormField>

              <FormField label="School Code" htmlFor="disc-code">
                <Input
                  id="disc-code"
                  value={draft.general?.schoolCode ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      general: {
                        ...draft.general,
                        schoolCode: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. 60123"
                />
              </FormField>

              <FormField label="Principal Name" htmlFor="disc-principal">
                <Input
                  id="disc-principal"
                  value={draft.general?.principalName ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      general: {
                        ...draft.general,
                        principalName: e.target.value,
                      },
                    })
                  }
                  placeholder="Full name"
                />
              </FormField>

              <FormField label="Principal Qualification" htmlFor="disc-qual">
                <Input
                  id="disc-qual"
                  value={draft.general?.principalQualification ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      general: {
                        ...draft.general,
                        principalQualification: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. M.Sc., B.Ed."
                />
              </FormField>
            </>
          )}

          {section === "staff" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Total Teachers" htmlFor="disc-total">
                  <Input
                    id="disc-total"
                    type="number"
                    min={0}
                    value={draft.staff?.totalTeachers ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        staff: {
                          ...draft.staff,
                          totalTeachers: parseOptionalNumber(e.target.value),
                        },
                      })
                    }
                    placeholder="0"
                  />
                </FormField>

                <FormField label="PGT Count" htmlFor="disc-pgt">
                  <Input
                    id="disc-pgt"
                    type="number"
                    min={0}
                    value={draft.staff?.pgt ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        staff: {
                          ...draft.staff,
                          pgt: parseOptionalNumber(e.target.value),
                        },
                      })
                    }
                    placeholder="0"
                  />
                </FormField>

                <FormField label="TGT Count" htmlFor="disc-tgt">
                  <Input
                    id="disc-tgt"
                    type="number"
                    min={0}
                    value={draft.staff?.tgt ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        staff: {
                          ...draft.staff,
                          tgt: parseOptionalNumber(e.target.value),
                        },
                      })
                    }
                    placeholder="0"
                  />
                </FormField>

                <FormField label="PRT Count" htmlFor="disc-prt">
                  <Input
                    id="disc-prt"
                    type="number"
                    min={0}
                    value={draft.staff?.prt ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        staff: {
                          ...draft.staff,
                          prt: parseOptionalNumber(e.target.value),
                        },
                      })
                    }
                    placeholder="0"
                  />
                </FormField>
              </div>

              <FormField label="Teacher-Section Ratio" htmlFor="disc-ratio">
                <Input
                  id="disc-ratio"
                  value={draft.staff?.teacherSectionRatio ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      staff: {
                        ...draft.staff,
                        teacherSectionRatio: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. 1:1.5"
                />
              </FormField>

              <FormField label="Special Educator" htmlFor="disc-special">
                <Input
                  id="disc-special"
                  value={draft.staff?.specialEducator ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      staff: {
                        ...draft.staff,
                        specialEducator: e.target.value,
                      },
                    })
                  }
                  placeholder="Name or availability status"
                />
              </FormField>

              <FormField
                label="Counsellor & Wellness Teacher"
                htmlFor="disc-counsellor"
              >
                <Input
                  id="disc-counsellor"
                  value={draft.staff?.counsellor ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      staff: {
                        ...draft.staff,
                        counsellor: e.target.value,
                      },
                    })
                  }
                  placeholder="Name or availability status"
                />
              </FormField>
            </>
          )}

          {section === "infrastructure" && (
            <>
              <FormField
                label="Total Campus Area (sq mtr)"
                htmlFor="disc-area"
              >
                <Input
                  id="disc-area"
                  value={draft.infrastructure?.campusAreaSqMtr ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      infrastructure: {
                        ...draft.infrastructure,
                        campusAreaSqMtr: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. 8500"
                />
              </FormField>

              <FormField
                label="Classrooms (No. & Size)"
                htmlFor="disc-classrooms"
              >
                <Input
                  id="disc-classrooms"
                  value={draft.infrastructure?.classroomsCount ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      infrastructure: {
                        ...draft.infrastructure,
                        classroomsCount: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. 32 rooms (500 sq ft each)"
                />
              </FormField>

              <FormField
                label="Labs (incl. Computer Lab)"
                htmlFor="disc-labs"
              >
                <Input
                  id="disc-labs"
                  value={draft.infrastructure?.labsCount ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      infrastructure: {
                        ...draft.infrastructure,
                        labsCount: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. 5 labs (Physics, Chem, Bio, Math, CS)"
                />
              </FormField>

              <div className="grid grid-cols-2 gap-4">
                <FormField label="Girls Toilets" htmlFor="disc-girls">
                  <Input
                    id="disc-girls"
                    type="number"
                    min={0}
                    value={draft.infrastructure?.girlsToilets ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        infrastructure: {
                          ...draft.infrastructure,
                          girlsToilets: parseOptionalNumber(e.target.value),
                        },
                      })
                    }
                    placeholder="0"
                  />
                </FormField>

                <FormField label="Boys Toilets" htmlFor="disc-boys">
                  <Input
                    id="disc-boys"
                    type="number"
                    min={0}
                    value={draft.infrastructure?.boysToilets ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        infrastructure: {
                          ...draft.infrastructure,
                          boysToilets: parseOptionalNumber(e.target.value),
                        },
                      })
                    }
                    placeholder="0"
                  />
                </FormField>
              </div>

              <FormField
                label="YouTube Inspection Video URL"
                htmlFor="disc-video"
              >
                <Input
                  id="disc-video"
                  value={draft.infrastructure?.inspectionVideoUrl ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      infrastructure: {
                        ...draft.infrastructure,
                        inspectionVideoUrl: e.target.value,
                      },
                    })
                  }
                  placeholder="https://youtube.com/watch?v=..."
                />
              </FormField>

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
                  checked={Boolean(draft.infrastructure?.internetFacility)}
                  onCheckedChange={(checked) =>
                    setDraft({
                      ...draft,
                      infrastructure: {
                        ...draft.infrastructure,
                        internetFacility: checked,
                      },
                    })
                  }
                />
              </div>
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