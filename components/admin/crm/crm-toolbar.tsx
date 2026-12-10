"use client";

import { FiDownload, FiPlus, FiSearch } from "react-icons/fi";
import { Button } from "@/components/ui/custom-button";
import { Input, Select } from "@/components/ui/form-controls";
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
  canExport: boolean;
  onOpenAddModal: () => void;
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
  canExport,
  onOpenAddModal,
}: CrmToolbarProps) {
  const tabs: { key: QuickFilter; label: string }[] = [
    { key: "all", label: `All (${counts.all})` },
    { key: "mine", label: `Assigned to Me (${counts.mine})` },
    { key: "due_today", label: `Due Today (${counts.dueToday})` },
    { key: "overdue", label: `Overdue (${counts.overdue})` },
  ];

  return (
    <div className="space-y-4">
      {/* Quick Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = quickFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onQuickFilterChange(tab.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition cursor-pointer ${
                active
                  ? "bg-slate-900 text-white border-slate-900"
                  : tab.key === "overdue" && counts.overdue > 0
                    ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search + Stage Filter + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative w-full sm:w-64">
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search student, parent, phone..."
              className="pl-9"
            />
            <FiSearch className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          <div className="w-full sm:w-48">
            <Select
              value={stageFilter}
              onChange={(e) => onStageFilterChange(e.target.value)}
              options={[{ label: "All Stages", value: "all" }, ...stageOptions]}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canExport && (
            <Button
              variant="outline"
              onClick={() => {
                window.location.href = "/api/admin/enquiries/export";
              }}
              leftIcon={<FiDownload className="w-4 h-4" />}
            >
              Export CSV
            </Button>
          )}
          <Button
            onClick={onOpenAddModal}
            leftIcon={<FiPlus className="w-4 h-4" />}
          >
            Add Enquiry
          </Button>
        </div>
      </div>
    </div>
  );
}