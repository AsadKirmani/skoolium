"use client";

import { Pencil, Trash2, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { StatusBadge } from "@/components/admin/shared";
import type { FacultyItem } from "./types";

interface FacultyGridProps {
  items: FacultyItem[];
  canManage: boolean;
  togglingId: string | null;
  onEdit: (item: FacultyItem) => void;
  onTogglePublish: (item: FacultyItem, nextState: boolean) => void;
  onDeleteRequest: (item: FacultyItem) => void;
}

export function FacultyGrid({
  items,
  canManage,
  togglingId,
  onEdit,
  onTogglePublish,
  onDeleteRequest,
}: FacultyGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const metaLine = [item.qualification, item.experience]
          .filter(Boolean)
          .join(" • ");

        return (
          <Card
            key={item.id}
            className="flex flex-col justify-between gap-0 border-border bg-surface py-0 shadow-none transition hover:border-border-strong"
          >
            <CardContent className="space-y-3 p-4">
              <div className="flex items-start gap-3">
                {item.photoUrl ? (
                  <img
                    src={item.photoUrl}
                    alt={item.name}
                    className="size-12 shrink-0 rounded-full border border-border object-cover"
                  />
                ) : (
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <UserCheck className="size-5" />
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-sm font-semibold text-foreground">
                      {item.name}
                    </h3>
                    <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                      #{item.displayOrder}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-primary">
                    {item.designation}
                  </p>
                  {item.department && (
                    <Badge
                      variant="secondary"
                      className="mt-1 rounded-full text-[10px] font-medium"
                    >
                      {item.department}
                    </Badge>
                  )}
                </div>
              </div>

              {metaLine && (
                <p className="text-xs text-muted-foreground">{metaLine}</p>
              )}

              {item.bio && (
                <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {item.bio}
                </p>
              )}
            </CardContent>

            <CardFooter className="flex items-center justify-between gap-2 border-t border-border bg-surface-muted/40 px-4 py-2.5">
              <div className="flex items-center gap-2">
                {canManage && (
                  <Switch
                    size="sm"
                    checked={item.isPublished}
                    disabled={togglingId === item.id}
                    onCheckedChange={(checked) =>
                      onTogglePublish(item, checked)
                    }
                    aria-label={`Toggle publish for ${item.name}`}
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
                    title="Edit profile"
                    onClick={() => onEdit(item)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Delete member"
                    className="text-error hover:bg-error-subtle hover:text-error"
                    onClick={() => onDeleteRequest(item)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              )}
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}