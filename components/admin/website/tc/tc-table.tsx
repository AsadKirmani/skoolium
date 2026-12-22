"use client";

import { ExternalLink, Loader2, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/admin/shared";
import type { TcRecord } from "./types";

interface TcTableProps {
  records: TcRecord[];
  togglingId: string | null;
  openingFileId: string | null;
  onEdit: (record: TcRecord) => void;
  onToggleVerified: (record: TcRecord, nextVerified: boolean) => void;
  onOpenPdf: (tcId: string) => void;
  onDeleteRequest: (record: TcRecord) => void;
}

export function TcTable({
  records,
  togglingId,
  openingFileId,
  onEdit,
  onToggleVerified,
  onOpenPdf,
  onDeleteRequest,
}: TcTableProps) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
      {/* Mobile Card List */}
      <div className="divide-y divide-border md:hidden">
        {records.map((rec) => (
          <div key={rec.id} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="break-words text-sm font-semibold text-foreground">
                  {rec.studentName}
                </p>
                <p className="break-words text-xs text-muted-foreground">
                  S/o, D/o {rec.fatherName}
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-foreground">
                {rec.tcNumber}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>Adm: {rec.admissionNo}</span>
              <span>•</span>
              <span className="font-medium text-foreground">
                {rec.classLastStudied}
              </span>
              <span>•</span>
              <span className="tabular-nums">{rec.issueDate}</span>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-2.5">
              <div className="flex items-center gap-2.5">
                <Switch
                  size="sm"
                  checked={rec.isVerified}
                  disabled={togglingId === rec.id}
                  onCheckedChange={(checked) => onToggleVerified(rec, checked)}
                  aria-label={`Toggle verified status for ${rec.tcNumber}`}
                />
                <StatusBadge
                  variant={rec.isVerified ? "verified" : "pending"}
                  label={rec.isVerified ? "Verified" : "Unverified"}
                />
              </div>

              <div className="inline-flex shrink-0 items-center gap-1">
                {rec.fileUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Open TC PDF"
                    aria-label={`Open PDF for ${rec.tcNumber}`}
                    disabled={openingFileId === rec.id}
                    onClick={() => onOpenPdf(rec.id)}
                  >
                    {openingFileId === rec.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <ExternalLink className="size-3.5" />
                    )}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title="Edit record"
                  aria-label={`Edit ${rec.tcNumber}`}
                  onClick={() => onEdit(rec)}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title="Delete record"
                  aria-label={`Delete ${rec.tcNumber}`}
                  className="text-error hover:bg-error-subtle hover:text-error"
                  onClick={() => onDeleteRequest(rec)}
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
                TC / Admission No.
              </TableHead>
              <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Student
              </TableHead>
              <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Class &amp; Issue Date
              </TableHead>
              <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="whitespace-nowrap text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.map((rec) => (
              <TableRow
                key={rec.id}
                className="border-border hover:bg-surface-muted/40"
              >
                <TableCell className="whitespace-nowrap py-3">
                  <p className="font-mono text-xs font-semibold text-foreground">
                    {rec.tcNumber}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Adm: {rec.admissionNo}
                  </p>
                </TableCell>

                <TableCell className="py-3">
                  <p className="font-medium text-foreground">
                    {rec.studentName}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    S/o, D/o {rec.fatherName}
                  </p>
                </TableCell>

                <TableCell className="whitespace-nowrap py-3 text-xs">
                  <p className="font-medium text-foreground">
                    {rec.classLastStudied}
                  </p>
                  <p className="mt-0.5 text-muted-foreground tabular-nums">
                    {rec.issueDate}
                  </p>
                </TableCell>

                <TableCell className="py-3">
                  <div className="flex items-center gap-2.5">
                    <Switch
                      size="sm"
                      checked={rec.isVerified}
                      disabled={togglingId === rec.id}
                      onCheckedChange={(checked) =>
                        onToggleVerified(rec, checked)
                      }
                      aria-label={`Toggle verified status for ${rec.tcNumber}`}
                    />
                    <StatusBadge
                      variant={rec.isVerified ? "verified" : "pending"}
                      label={rec.isVerified ? "Verified" : "Unverified"}
                    />
                  </div>
                </TableCell>

                <TableCell className="py-3 text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    {rec.fileUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Open TC PDF"
                        aria-label={`Open PDF for ${rec.tcNumber}`}
                        disabled={openingFileId === rec.id}
                        onClick={() => onOpenPdf(rec.id)}
                      >
                        {openingFileId === rec.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <ExternalLink className="size-3.5" />
                        )}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Edit record"
                      aria-label={`Edit ${rec.tcNumber}`}
                      onClick={() => onEdit(rec)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Delete record"
                      aria-label={`Delete ${rec.tcNumber}`}
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() => onDeleteRequest(rec)}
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
  );
}
