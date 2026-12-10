"use client";

import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import type { NoticeItem } from "./types";

interface NoticesTableProps {
  notices: NoticeItem[];
  togglingId: string | null;
  onEdit: (notice: NoticeItem) => void;
  onTogglePublish: (notice: NoticeItem, nextState: boolean) => void;
  onDeleteRequest: (notice: NoticeItem) => void;
}

export function NoticesTable({
  notices,
  togglingId,
  onEdit,
  onTogglePublish,
  onDeleteRequest,
}: NoticesTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <Table>
        <TableHeader className="bg-surface-muted/70">
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Notice Title
            </TableHead>
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Category
            </TableHead>
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Date
            </TableHead>
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Status
            </TableHead>
            <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {notices.map((notice) => (
            <TableRow
              key={notice.id}
              className="border-border hover:bg-surface-muted/40"
            >
              <TableCell className="max-w-md py-3">
                <p className="truncate font-medium text-foreground">
                  {notice.title}
                </p>
                {notice.attachmentUrl && (
                  <a
                    href={notice.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <span>View Attachment</span>
                    <ExternalLink className="size-3" />
                  </a>
                )}
              </TableCell>

              <TableCell className="py-3">
                <Badge
                  variant="secondary"
                  className="rounded-full text-[11px] font-medium"
                >
                  {notice.category}
                </Badge>
              </TableCell>

              <TableCell className="py-3 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                {notice.noticeDate}
              </TableCell>

              <TableCell className="py-3">
                <div className="flex items-center gap-2.5">
                  <Switch
                    size="sm"
                    checked={notice.isPublished}
                    disabled={togglingId === notice.id}
                    onCheckedChange={(checked) =>
                      onTogglePublish(notice, checked)
                    }
                    aria-label={`Toggle publish status for ${notice.title}`}
                  />
                  <StatusBadge
                    variant={notice.isPublished ? "published" : "draft"}
                  />
                </div>
              </TableCell>

              <TableCell className="py-3 text-right">
                <div className="inline-flex items-center justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Edit notice"
                    onClick={() => onEdit(notice)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Delete notice"
                    className="text-error hover:bg-error-subtle hover:text-error"
                    onClick={() => onDeleteRequest(notice)}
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
  );
}