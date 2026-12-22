"use client";

import { Award, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { StatusBadge } from "@/components/admin/shared";
import type { AchievementItem } from "./types";
import Image from "next/image";

interface AchievementsGridProps {
  items: AchievementItem[];
  togglingId: string | null;
  canDelete: boolean;
  onEdit: (item: AchievementItem) => void;
  onTogglePublish: (item: AchievementItem, nextState: boolean) => void;
  onDeleteRequest: (item: AchievementItem) => void;
}

export function AchievementsGrid({
  items,
  togglingId,
  canDelete,
  onEdit,
  onTogglePublish,
  onDeleteRequest,
}: AchievementsGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <Card
          key={item.id}
          className="flex flex-col justify-between gap-0 overflow-hidden border-border bg-surface py-0 shadow-none transition hover:border-border-strong"
        >
          <div>
            {item.imageUrl ? (
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-surface-muted">
                <Image
                  src={item.imageUrl}
                  alt={item.studentName}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover object-top"
                />
              </div>
            ) : (
              <div className="flex aspect-[16/10] w-full items-center justify-center border-b border-border bg-surface-muted/70 text-primary/40">
                <Award className="size-10" />
              </div>
            )}

            <CardContent className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant="secondary"
                  className="inline-flex items-center gap-1 rounded-full text-[11px] font-medium"
                >
                  <Award className="size-3" />
                  {item.groupLabel}
                </Badge>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {item.session} • #{item.displayOrder}
                </span>
              </div>

              <div className="flex items-start justify-between gap-2 pt-0.5">
                <h3 className="text-sm font-semibold text-foreground">
                  {item.studentName}
                </h3>
                {item.rankBadge && (
                  <span className="shrink-0 rounded-full border border-warning-border bg-warning-subtle px-2 py-0.5 text-[10px] font-semibold text-warning">
                    {item.rankBadge}
                  </span>
                )}
              </div>

              <p className="text-xs font-medium text-primary">
                {item.scoreOrTitle}
              </p>
            </CardContent>
          </div>

          <CardFooter className="flex items-center justify-between gap-2 border-t border-border bg-surface-muted/40 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Switch
                size="sm"
                checked={item.isPublished}
                disabled={togglingId === item.id}
                onCheckedChange={(checked) => onTogglePublish(item, checked)}
                aria-label={`Toggle publish for ${item.studentName}`}
              />
              <StatusBadge variant={item.isPublished ? "published" : "draft"} />
            </div>

            <div className="inline-flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Edit achievement"
                aria-label={`Edit ${item.studentName}`}
                onClick={() => onEdit(item)}
              >
                <Pencil className="size-3.5" />
              </Button>
              {canDelete && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title="Delete achievement"
                  aria-label={`Delete ${item.studentName}`}
                  className="text-error hover:bg-error-subtle hover:text-error"
                  onClick={() => onDeleteRequest(item)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
