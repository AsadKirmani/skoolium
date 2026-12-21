"use client";

import { Award } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import type { AchievementItem } from "./types";
import Image from "next/image";

interface AchievementsGridProps {
  items: AchievementItem[];
  canDelete: boolean;
  onDeleteRequest: (item: AchievementItem) => void;
}

export function AchievementsGrid({
  items,
  canDelete,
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

          {canDelete && (
            <CardFooter className="flex items-center justify-end border-t border-border bg-surface-muted/40 px-4 py-2">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="text-error hover:bg-error-subtle hover:text-error"
                onClick={() => onDeleteRequest(item)}
              >
                Delete
              </Button>
            </CardFooter>
          )}
        </Card>
      ))}
    </div>
  );
}
