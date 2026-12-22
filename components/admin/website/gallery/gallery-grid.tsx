"use client";

import { Calendar, Eye, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { StatusBadge } from "@/components/admin/shared";
import type { GalleryItem } from "./types";
import Image from "next/image";

interface GalleryGridProps {
  items: GalleryItem[];
  togglingId: string | null;
  onPreview: (item: GalleryItem) => void;
  onEdit: (item: GalleryItem) => void;
  onTogglePublish: (item: GalleryItem, nextState: boolean) => void;
  onDeleteRequest: (item: GalleryItem) => void;
}

export function GalleryGrid({
  items,
  togglingId,
  onPreview,
  onEdit,
  onTogglePublish,
  onDeleteRequest,
}: GalleryGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card
          key={item.id}
          className="flex flex-col justify-between gap-0 overflow-hidden border-border bg-surface py-0 shadow-none transition hover:border-border-strong"
        >
          <div>
            <button
              type="button"
              onClick={() => onPreview(item)}
              className="group relative block aspect-[4/3] w-full overflow-hidden bg-surface-muted cursor-pointer"
            >
              <Image
                src={item.imageUrl}
                alt={item.title}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition duration-300 group-hover:scale-105"
              />
              <span className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-md bg-surface/90 text-foreground opacity-0 shadow-xs backdrop-blur-xs transition group-hover:opacity-100">
                <Eye className="size-3.5" />
              </span>
            </button>

            <CardContent className="space-y-1.5 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant="secondary"
                  className="rounded-full text-[10px] font-medium"
                >
                  {item.category}
                </Badge>
                {item.eventDate && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                    <Calendar className="size-3" />
                    {item.eventDate}
                  </span>
                )}
              </div>

              <h3 className="line-clamp-1 text-sm font-semibold text-foreground">
                {item.title}
              </h3>
            </CardContent>
          </div>

          <CardFooter className="flex items-center justify-between gap-2 border-t border-border bg-surface-muted/40 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Switch
                size="sm"
                checked={item.isPublished}
                disabled={togglingId === item.id}
                onCheckedChange={(checked) => onTogglePublish(item, checked)}
                aria-label={`Toggle publish for ${item.title}`}
              />
              <StatusBadge variant={item.isPublished ? "published" : "draft"} />
            </div>

            <div className="inline-flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Edit photo"
                aria-label={`Edit ${item.title}`}
                onClick={() => onEdit(item)}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Delete photo"
                aria-label={`Delete ${item.title}`}
                className="text-error hover:bg-error-subtle hover:text-error"
                onClick={() => onDeleteRequest(item)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
