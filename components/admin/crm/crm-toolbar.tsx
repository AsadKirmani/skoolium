"use client";

import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { QuickFilter } from "./types";

interface CrmToolbarProps {
  counts: { all: number; mine: number; dueToday: number; overdue: number };
  quickFilter: QuickFilter;
  onQuickFilterChange: (next: QuickFilter) => void;
  search: string;
  onSearchChange: (next: string) => void;
  stageFilter: string;
  onStageFilterChange: (next: string) => void;
  stageOptions: { label: string; value: string }[];
  stageMap: Map<string, string>;
}

export function CrmToolbar({
  counts,
  quickFilter,
  onQuickFilterChange,
  search,
  onSearchChange,
  stageFilter,
  onStageFilterChange,
  stageOptions,
  stageMap,
}: CrmToolbarProps) {
  const tabs: { key: QuickFilter; label: string }[] = [
    { key: "all", label: `All (${counts.all})` },
    { key: "mine", label: `Assigned to Me (${counts.mine})` },
    { key: "due_today", label: `Due Today (${counts.dueToday})` },
    { key: "overdue", label: `Overdue (${counts.overdue})` },
  ];

  const activeStageLabel =
    stageFilter === "all"
      ? "All Stages"
      : (stageMap.get(stageFilter) ?? "All Stages");

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      {/* Quick Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {tabs.map((tab) => {
          const active = quickFilter === tab.key;
          const isOverdueAlert = tab.key === "overdue" && counts.overdue > 0;

          return (
            <Button
              key={tab.key}
              type="button"
              size="sm"
              variant={
                active
                  ? "default"
                  : isOverdueAlert
                    ? "destructive-subtle"
                    : "outline"
              }
              onClick={() => onQuickFilterChange(tab.key)}
            >
              {tab.label}
            </Button>
          );
        })}
      </div>

      {/* Search & Stage Filter */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search student, parent, phone..."
            className="h-8.5 pl-8.5 text-xs"
          />
        </div>

        <div className="w-full sm:w-44">
          <Select
            value={stageFilter}
            onValueChange={(val) => {
              if (val) onStageFilterChange(val);
            }}
          >
            <SelectTrigger className="h-8.5 w-full text-xs">
              <SelectValue>{activeStageLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stages</SelectItem>
              {stageOptions.map((stage) => (
                <SelectItem key={stage.value} value={stage.value}>
                  {stage.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}