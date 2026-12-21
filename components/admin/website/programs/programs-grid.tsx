"use client";

import {
  BookOpen,
  Clock,
  ExternalLink,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { StatusBadge } from "@/components/admin/shared";
import type { ProgramItem } from "./types";

interface ProgramsGridProps {
  items: ProgramItem[];
  canManage: boolean;
  togglingId: string | null;
  onEdit: (item: ProgramItem) => void;
  onTogglePublish: (item: ProgramItem, nextState: boolean) => void;
  onDeleteRequest: (item: ProgramItem) => void;
}

export function ProgramsGrid({
  items,
  canManage,
  togglingId,
  onEdit,
  onTogglePublish,
  onDeleteRequest,
}: ProgramsGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <Card
          key={item.id}
          className="flex flex-col justify-between gap-0 border-border bg-surface py-0 shadow-none transition hover:border-border-strong"
        >
          <CardHeader className="space-y-2 px-4 pt-4 pb-2">
            <div className="flex items-center justify-between gap-2">
              <Badge
                variant="secondary"
                className="inline-flex items-center gap-1 rounded-full text-[11px] font-medium"
              >
                <BookOpen className="size-3" />
                {item.category}
              </Badge>
              <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                #{item.displayOrder}
              </span>
            </div>

            <h3 className="text-sm font-semibold leading-snug text-foreground">
              {item.title}
            </h3>

            {item.feeSummary && (
              <p className="text-xs font-semibold text-primary">
                {item.feeSummary}
              </p>
            )}
          </CardHeader>

          <CardContent className="flex-1 space-y-2 px-4 pb-4 text-xs text-muted-foreground">
            {item.eligibility && (
              <p>
                <span className="font-medium text-foreground">
                  Eligibility:
                </span>{" "}
                {item.eligibility}
              </p>
            )}

            {(item.durationOrAge || item.intake) && (
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                {item.durationOrAge && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3 text-primary" />
                    {item.durationOrAge}
                  </span>
                )}
                {item.intake && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="size-3 text-primary" />
                    {item.intake}
                  </span>
                )}
              </div>
            )}

            {item.description && (
              <p className="line-clamp-2 text-xs leading-relaxed">
                {item.description}
              </p>
            )}

            {item.syllabusUrl && (
              <a
                href={item.syllabusUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-primary hover:underline"
              >
                <span>Syllabus / Fee PDF</span>
                <ExternalLink className="size-3" />
              </a>
            )}
          </CardContent>

          <CardFooter className="flex items-center justify-between gap-2 border-t border-border bg-surface-muted/40 px-4 py-2.5">
            <div className="flex items-center gap-2">
              {canManage && (
                <Switch
                  size="sm"
                  checked={item.isPublished}
                  disabled={togglingId === item.id}
                  onCheckedChange={(checked) => onTogglePublish(item, checked)}
                  aria-label={`Toggle publish for ${item.title}`}
                />
              )}
              <StatusBadge
                variant={item.isPublished ? "published" : "draft"}
              />
            </div>

            {canManage && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title="Edit"
                  onClick={() => onEdit(item)}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title="Delete"
                  className="text-error hover:bg-error-subtle hover:text-error"
                  onClick={() => onDeleteRequest(item)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            )}
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}