"use client";

import { ExternalLink, FileText, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/admin/shared";
import type { DisclosureDoc } from "./types";

interface DisclosureDocsTableProps {
  docs: DisclosureDoc[];
  onAddRequest: () => void;
  onEdit: (doc: DisclosureDoc) => void;
  onDeleteRequest: (doc: DisclosureDoc) => void;
}

export function DisclosureDocsTable({
  docs,
  onAddRequest,
  onEdit,
  onDeleteRequest,
}: DisclosureDocsTableProps) {
  if (docs.length === 0) {
    return (
      <EmptyState
        icon={<FileText />}
        title="No statutory documents uploaded"
        description="Upload affiliation certificates, NOCs, fee structures, and academic calendars as PDFs."
        action={<Button onClick={onAddRequest}>Add First Document</Button>}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-surface-muted/70">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="w-20 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Order
              </TableHead>
              <TableHead className="w-28 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Code
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Document Title
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                PDF File
              </TableHead>
              <TableHead className="w-24 text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {docs.map((doc) => (
              <TableRow
                key={doc.id}
                className="border-border hover:bg-surface-muted/40"
              >
                <TableCell className="py-3 text-xs text-muted-foreground tabular-nums">
                  #{doc.displayOrder}
                </TableCell>
                <TableCell className="py-3">
                  <Badge
                    variant="secondary"
                    className="rounded-md font-mono text-[11px] font-semibold"
                  >
                    {doc.code}
                  </Badge>
                </TableCell>
                <TableCell className="py-3 font-medium text-foreground">
                  {doc.title}
                </TableCell>
                <TableCell className="py-3">
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <span>
                      View PDF
                      {doc.fileSizeLabel ? ` (${doc.fileSizeLabel})` : ""}
                    </span>
                    <ExternalLink className="size-3" />
                  </a>
                </TableCell>
                <TableCell className="py-3 text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Edit document"
                      aria-label={`Edit ${doc.code}`}
                      onClick={() => onEdit(doc)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Delete document"
                      aria-label={`Delete ${doc.code}`}
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() => onDeleteRequest(doc)}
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
