"use client";

import { useCallback, useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowDown,
  ArrowUp,
  Kanban,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AdminPage,
  ConfirmDialog,
  EmptyState,
  FormInput,
  StatusBadge,
  TableSkeleton,
} from "@/components/admin/shared";
import type { AdmissionStageItem } from "./types";

// Dedicated stages API route lagana (enquiries route stage POST/PATCH/DELETE handle nahi karta)
const STAGES_API = "/api/admin/enquiries/stages";

const stageFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Stage name must be at least 2 characters")
    .max(60, "Stage name is too long"),
  isAdmitted: z.boolean(),
  isTerminal: z.boolean(),
});

type StageFormValues = z.infer<typeof stageFormSchema>;

const EMPTY_FORM: StageFormValues = {
  name: "",
  isAdmitted: false,
  isTerminal: false,
};

export function StagesManager() {
  const [stages, setStages] = useState<AdmissionStageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<AdmissionStageItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdmissionStageItem | null>(
    null,
  );

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<StageFormValues>({
    resolver: zodResolver(stageFormSchema),
    mode: "onTouched",
    defaultValues: EMPTY_FORM,
  });

  const isAdmitted = useWatch({ control, name: "isAdmitted" });

  const loadStages = useCallback(() => {
    return fetch(STAGES_API, { credentials: "same-origin" })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load admission stages");
        }
        return ((data?.stages as AdmissionStageItem[]) ?? []).sort(
          (a, b) => a.sortOrder - b.sortOrder,
        );
      })
      .then((list) => setStages(list))
      .catch((err) => {
        toast.error(
          err instanceof Error ? err.message : "Failed to load admission stages",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void loadStages();
  }, [loadStages]);

  function openCreate() {
    setEditing(null);
    reset(EMPTY_FORM);
    setSheetOpen(true);
  }

  function openEdit(stage: AdmissionStageItem) {
    setEditing(stage);
    reset({
      name: stage.name,
      isAdmitted: Boolean(stage.isAdmitted),
      isTerminal: Boolean(stage.isTerminal),
    });
    setSheetOpen(true);
  }

  async function onSubmit(values: StageFormValues) {
    try {
      const isEdit = Boolean(editing);
      const res = await fetch(STAGES_API, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(
          isEdit
            ? {
                id: editing!.id,
                name: values.name,
                isAdmitted: values.isAdmitted,
                isTerminal: values.isTerminal || values.isAdmitted,
              }
            : {
                name: values.name,
                sortOrder: stages.length + 1,
                isAdmitted: values.isAdmitted,
                isTerminal: values.isTerminal || values.isAdmitted,
              },
        ),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save admission stage");
      }

      toast.success(isEdit ? "Stage updated" : "Admission stage added");
      setSheetOpen(false);
      await loadStages();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save admission stage",
      );
    }
  }

  async function moveStage(index: number, direction: -1 | 1) {
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= stages.length) return;

    const current = stages[index];
    const target = stages[swapIdx];
    setBusyId(current.id);

    try {
      const res = await fetch(STAGES_API, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          reorder: [
            { id: current.id, sortOrder: target.sortOrder },
            { id: target.id, sortOrder: current.sortOrder },
          ],
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to reorder stages");
      }
      await loadStages();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to reorder stages",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      const res = await fetch(STAGES_API, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete stage");
      }
      toast.success("Stage deleted");
      setDeleteTarget(null);
      await loadStages();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete stage",
      );
    } finally {
      setBusyId(null);
    }
  }

  function getStageStatusBadge(stage: AdmissionStageItem) {
    if (stage.isAdmitted) {
      return <StatusBadge variant="published" label="Admitted" />;
    }
    if (stage.isTerminal) {
      return <StatusBadge variant="draft" label="Closed" />;
    }
    return <StatusBadge variant="pending" label="In Progress" />;
  }

  return (
    <AdminPage
      title="Admission Stages"
      description="Configure the step-by-step journey from first enquiry to confirmed admission."
      count={!loading ? stages.length : undefined}
      actions={<Button onClick={openCreate}>Add Stage</Button>}
    >
      {loading ? (
        <TableSkeleton rows={5} columns={4} />
      ) : stages.length === 0 ? (
        <EmptyState
          icon={<Kanban />}
          title="No admission stages configured"
          description="Add stages like Enquiry Received, Campus Visit, Interaction, and Admitted."
          action={<Button onClick={openCreate}>Add First Stage</Button>}
        />
      ) : (
        <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
          {/* Mobile Card List */}
          <div className="divide-y divide-border md:hidden">
            {stages.map((stage, idx) => (
              <div key={stage.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="break-words text-sm font-semibold text-foreground">
                      {idx + 1}. {stage.name}
                    </p>
                    {typeof stage.enquiryCount === "number" && (
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {stage.enquiryCount} enquiries
                      </p>
                    )}
                  </div>
                  {getStageStatusBadge(stage)}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                  <div className="inline-flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      title="Move up"
                      disabled={idx === 0 || busyId === stage.id}
                      onClick={() => void moveStage(idx, -1)}
                    >
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      title="Move down"
                      disabled={
                        idx === stages.length - 1 || busyId === stage.id
                      }
                      onClick={() => void moveStage(idx, 1)}
                    >
                      <ArrowDown className="size-3.5" />
                    </Button>
                  </div>

                  <div className="inline-flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Edit stage"
                      onClick={() => openEdit(stage)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Delete stage"
                      disabled={Boolean(stage.isDefault)}
                      className="text-error hover:bg-error-subtle hover:text-error disabled:opacity-40"
                      onClick={() => setDeleteTarget(stage)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <Table>
              <TableHeader className="bg-surface-muted/70">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Order
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Stage Name
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Type
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stages.map((stage, idx) => (
                  <TableRow
                    key={stage.id}
                    className="border-border hover:bg-surface-muted/40"
                  >
                    <TableCell className="py-3 font-mono text-xs text-muted-foreground tabular-nums">
                      #{idx + 1}
                    </TableCell>

                    <TableCell className="py-3">
                      <p className="font-medium text-foreground">
                        {stage.name}
                      </p>
                      {typeof stage.enquiryCount === "number" && (
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {stage.enquiryCount} enquiries
                        </p>
                      )}
                    </TableCell>

                    <TableCell className="py-3">
                      {getStageStatusBadge(stage)}
                    </TableCell>

                    <TableCell className="py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          title="Move up"
                          disabled={idx === 0 || busyId === stage.id}
                          onClick={() => void moveStage(idx, -1)}
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          title="Move down"
                          disabled={
                            idx === stages.length - 1 || busyId === stage.id
                          }
                          onClick={() => void moveStage(idx, 1)}
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          title="Edit stage"
                          onClick={() => openEdit(stage)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          title="Delete stage"
                          disabled={Boolean(stage.isDefault)}
                          className="text-error hover:bg-error-subtle hover:text-error disabled:opacity-40"
                          onClick={() => setDeleteTarget(stage)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Add / Edit Stage Sheet */}
      <Sheet
        open={sheetOpen}
        onOpenChange={(next) => {
          if (!isSubmitting) setSheetOpen(next);
        }}
      >
        <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle>
              {editing ? "Edit Admission Stage" : "Add Admission Stage"}
            </SheetTitle>
            <SheetDescription>
              Define how enquiries progress through your school admission
              process.
            </SheetDescription>
          </SheetHeader>

          <form
            id="stage-sheet-form"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
          >
            <FormInput
              control={control}
              name="name"
              label="Stage Name"
              placeholder="e.g. Campus Visit Scheduled"
              required
              disabled={isSubmitting}
            />

            <Controller
              control={control}
              name="isAdmitted"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5">
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-foreground">
                      Counts as Admitted
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Enquiries in this stage count toward confirmed admissions
                    </p>
                  </div>
                  <Switch
                    checked={field.value}
                    disabled={isSubmitting}
                    onCheckedChange={(checked) => {
                      field.onChange(checked);
                      if (checked) setValue("isTerminal", true);
                    }}
                  />
                </div>
              )}
            />

            <Controller
              control={control}
              name="isTerminal"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5">
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-foreground">
                      Closed / Final Stage
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Stop showing follow-up reminders once an enquiry reaches
                      here
                    </p>
                  </div>
                  <Switch
                    checked={field.value || isAdmitted}
                    disabled={isAdmitted || isSubmitting}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />
          </form>

          <SheetFooter className="border-t border-border bg-surface-muted/50 px-4 py-3">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setSheetOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="stage-sheet-form"
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
              {editing ? "Update Stage" : "Save Stage"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Admission Stage"
        description={`Delete "${deleteTarget?.name ?? ""}"? Move any enquiries in this stage to another stage first.`}
        confirmLabel="Delete"
        loading={Boolean(busyId)}
        onConfirm={confirmDelete}
      />
    </AdminPage>
  );
}
