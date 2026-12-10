"use client";

import { Clock, MessageCircle, Phone } from "lucide-react";
import { formatDateInputIst } from "@/lib/date-utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DatePicker, StatusBadge } from "@/components/admin/shared";
import type { Lead, PatchLeadInput } from "./types";

const UNASSIGNED_VALUE = "__unassigned__";

interface LeadsTableProps {
  leads: Lead[];
  patchingId: string | null;
  canAssign: boolean;
  stageOptions: { label: string; value: string }[];
  stageMap: Map<string, string>;
  staffOptions: { label: string; value: string }[];
  staffMap: Map<string, string>;
  onPatchLead: (leadId: string, payload: PatchLeadInput) => Promise<void>;
  onSelectLead: (leadId: string) => void;
}

export function LeadMetadataBadges({
  metadata,
}: {
  metadata?: Record<string, string | boolean | undefined> | null;
}) {
  if (!metadata) return null;

  const hasAny =
    metadata.childDob ||
    metadata.trialClassRequested ||
    metadata.previousSchool ||
    metadata.lastQualification ||
    metadata.entranceScore;

  if (!hasAny) return null;

  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {metadata.childDob && (
        <span className="rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          DOB: {String(metadata.childDob)}
        </span>
      )}
      {metadata.trialClassRequested && (
        <span className="rounded border border-warning-border bg-warning-subtle px-1.5 py-0.5 text-[10px] font-medium text-warning">
          Trial Class
        </span>
      )}
      {metadata.previousSchool && (
        <span className="rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          Prev: {String(metadata.previousSchool)}
        </span>
      )}
      {metadata.lastQualification && (
        <span className="rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          Qual: {String(metadata.lastQualification)}
        </span>
      )}
      {metadata.entranceScore && (
        <span className="rounded border border-info-border bg-info-subtle px-1.5 py-0.5 text-[10px] font-medium text-info">
          Score: {String(metadata.entranceScore)}
        </span>
      )}
    </div>
  );
}

export function LeadsTable({
  leads,
  patchingId,
  canAssign,
  stageOptions,
  stageMap,
  staffOptions,
  staffMap,
  onPatchLead,
  onSelectLead,
}: LeadsTableProps) {
  const todayStr = formatDateInputIst(new Date());

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <Table>
        <TableHeader className="bg-surface-muted/70">
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Student / Parent
            </TableHead>
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Class &amp; Details
            </TableHead>
            <TableHead className="w-44 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Pipeline Stage
            </TableHead>
            <TableHead className="w-44 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Assigned To
            </TableHead>
            <TableHead className="w-44 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Next Follow-up
            </TableHead>
            <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => {
            const dialPhone = lead.phone.replace(/[^0-9+]/g, "");
            const cleanPhone = lead.phone.replace(/\D/g, "").slice(-10);
            const followUpYmd = formatDateInputIst(lead.nextFollowUpAt);
            const isOverdue = Boolean(followUpYmd && followUpYmd < todayStr);
            const isDueToday = Boolean(followUpYmd && followUpYmd === todayStr);
            const isPatching = patchingId === lead.id;

            const currentStageLabel =
              (lead.stageId ? stageMap.get(lead.stageId) : null) ??
              "Select stage";
            const currentStaffLabel =
              (lead.assignedTo ? staffMap.get(lead.assignedTo) : null) ??
              "Unassigned";

            return (
              <TableRow
                key={lead.id}
                className="border-border hover:bg-surface-muted/40"
              >
                <TableCell className="py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectLead(lead.id)}
                      className="text-left text-sm font-semibold text-foreground transition hover:text-primary hover:underline cursor-pointer"
                    >
                      {lead.studentName}
                    </button>
                    {isOverdue && (
                      <StatusBadge variant="error" label="Overdue" />
                    )}
                    {isDueToday && (
                      <StatusBadge variant="pending" label="Today" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {lead.parentName} • {lead.phone}
                  </p>
                </TableCell>

                <TableCell className="py-3">
                  <p className="text-xs font-medium text-foreground">
                    {lead.classApplyingFor}
                  </p>
                  <LeadMetadataBadges metadata={lead.metadata} />
                </TableCell>

                <TableCell className="w-44 py-3">
                  <Select
                    value={lead.stageId ?? ""}
                    disabled={isPatching}
                    onValueChange={(val) => {
                      if (val) void onPatchLead(lead.id, { stageId: val });
                    }}
                  >
                    <SelectTrigger className="h-8.5 w-full text-xs">
                      <SelectValue>{currentStageLabel}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {stageOptions.map((stage) => (
                        <SelectItem key={stage.value} value={stage.value}>
                          {stage.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>

                <TableCell className="w-44 py-3">
                  {canAssign ? (
                    <Select
                      value={lead.assignedTo ?? UNASSIGNED_VALUE}
                      disabled={isPatching}
                      onValueChange={(val) => {
                        if (!val) return;
                        void onPatchLead(lead.id, {
                          assignedTo: val === UNASSIGNED_VALUE ? null : val,
                        });
                      }}
                    >
                      <SelectTrigger className="h-8.5 w-full text-xs">
                        <SelectValue>{currentStaffLabel}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED_VALUE}>
                          Unassigned
                        </SelectItem>
                        {staffOptions
                          .filter((opt) => opt.value !== "")
                          .map((member) => (
                            <SelectItem key={member.value} value={member.value}>
                              {member.label}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {currentStaffLabel}
                    </span>
                  )}
                </TableCell>

                <TableCell className="w-44 py-3">
                  <DatePicker
                    value={followUpYmd}
                    allowClear
                    disabled={isPatching}
                    placeholder="Set date"
                    onChange={(nextYmd) => {
                      void onPatchLead(lead.id, {
                        nextFollowUpAt: nextYmd
                          ? `${nextYmd}T09:00:00+05:30`
                          : null,
                      });
                    }}
                  />
                </TableCell>

                <TableCell className="py-3 text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Follow-up logs"
                      onClick={() => onSelectLead(lead.id)}
                    >
                      <Clock className="size-3.5" />
                    </Button>
                    {dialPhone && (
                      <a
                        href={`tel:${dialPhone}`}
                        title="Call parent"
                        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
                      >
                        <Phone className="size-3.5" />
                      </a>
                    )}
                    {cleanPhone.length === 10 && (
                      <a
                        href={`https://wa.me/91${cleanPhone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="WhatsApp parent"
                        className="inline-flex size-7 items-center justify-center rounded-md text-success transition hover:bg-success-subtle"
                      >
                        <MessageCircle className="size-3.5" />
                      </a>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}