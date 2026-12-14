"use client";

import { useMemo, useState } from "react";
import { Loader2, Search, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  EmptyState,
  PageHeader,
  TableSkeleton,
} from "@/components/admin/shared";
import { EnquiryTimeline } from "../enquiry-timeline";
import { AddEnquiryModal } from "./add-enquiry-modal";
import { CrmToolbar } from "./crm-toolbar";
import { LeadMetadataBadges, LeadsTable } from "./leads-table";
import { useCrmLeads } from "./use-crm-leads";

export default function CrmBoard() {
  const {
    leads,
    filteredLeads,
    stages,
    staff,
    currentUser,
    counts,
    search,
    setSearch,
    stageFilter,
    setStageFilter,
    quickFilter,
    setQuickFilter,
    timelineKey,
    hasMore,
    loading,
    loadingMore,
    patchingId,
    loadMore,
    createLead,
    patchLead,
  } = useCrmLeads();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const canAssign =
    currentUser?.role === "school_admin" || currentUser?.role === "crm_manager";
  const canExport = currentUser?.role === "school_admin";

  const stageOptions = useMemo(
    () => stages.map((st) => ({ label: st.name, value: st.id })),
    [stages],
  );

  const stageMap = useMemo(
    () => new Map(stages.map((st) => [st.id, st.name])),
    [stages],
  );

  const staffOptions = useMemo(
    () => [
      { label: "Unassigned", value: "" },
      ...staff.map((u) => ({ label: u.name, value: u.id })),
    ],
    [staff],
  );

  const staffMap = useMemo(
    () => new Map(staff.map((u) => [u.id, u.name])),
    [staff],
  );

  const activeLead = leads.find((l) => l.id === selectedLeadId) ?? null;
  const activeDialPhone = activeLead?.phone.replace(/[^0-9+]/g, "") ?? "";
  const activeWaPhone = activeLead?.phone.replace(/\D/g, "").slice(-10) ?? "";

  const hasActiveFilters =
    search.trim() !== "" || stageFilter !== "all" || quickFilter !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admission CRM"
        description="Track enquiries, manage pipeline stages, assign owners, and log parent follow-ups."
        count={!loading ? leads.length : undefined}
        actions={
          <>
            {canExport && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  window.location.href = "/api/admin/enquiries/export";
                }}
              >
                Export CSV
              </Button>
            )}
            <Button type="button" onClick={() => setAddModalOpen(true)}>
              Add Enquiry
            </Button>
          </>
        }
      />

      {!loading && (leads.length > 0 || hasActiveFilters) && (
        <CrmToolbar
          counts={counts}
          quickFilter={quickFilter}
          onQuickFilterChange={setQuickFilter}
          search={search}
          onSearchChange={setSearch}
          stageFilter={stageFilter}
          onStageFilterChange={setStageFilter}
          stageOptions={stageOptions}
          stageMap={stageMap}
        />
      )}

      {loading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : leads.length === 0 && !hasActiveFilters ? (
        <EmptyState
          icon={<Users />}
          title="No admission enquiries yet"
          description="Walk-in, call, and public website enquiries will appear here for stage tracking and follow-ups."
          action={
            <Button type="button" onClick={() => setAddModalOpen(true)}>
              Add First Enquiry
            </Button>
          }
        />
      ) : filteredLeads.length === 0 ? (
        <EmptyState
          icon={<Search />}
          title="No matching enquiries"
          description="Try clearing your search query, stage filter, or follow-up filter."
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setStageFilter("all");
                  setQuickFilter("all");
                }}
              >
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <LeadsTable
            leads={filteredLeads}
            patchingId={patchingId}
            canAssign={canAssign}
            stageOptions={stageOptions}
            stageMap={stageMap}
            staffOptions={staffOptions}
            staffMap={staffMap}
            onPatchLead={patchLead}
            onSelectLead={setSelectedLeadId}
          />

          {hasMore && (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingMore}
                onClick={() => void loadMore()}
                className="gap-2"
              >
                {loadingMore && <Loader2 className="size-3.5 animate-spin" />}
                <span>
                  {loadingMore ? "Loading more..." : "Load More Enquiries"}
                </span>
              </Button>
            </div>
          )}
        </div>
      )}

      <AddEnquiryModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSubmitLead={createLead}
      />

      <Sheet
        open={Boolean(activeLead)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedLeadId(null);
        }}
      >
        <SheetContent side="right" className="flex w-full flex-col sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle>
              {activeLead ? activeLead.studentName : "Lead Activity"}
            </SheetTitle>
            {activeLead && (
              <SheetDescription>
                Parent: {activeLead.parentName} • {activeLead.phone}
              </SheetDescription>
            )}
          </SheetHeader>

          {activeLead && (
            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
              <div className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="secondary"
                    className="rounded-full text-[11px] font-medium"
                  >
                    {activeLead.classApplyingFor}
                  </Badge>
                  {activeLead.stageId && stageMap.get(activeLead.stageId) && (
                    <Badge
                      variant="outline"
                      className="rounded-full text-[11px] font-medium"
                    >
                      {stageMap.get(activeLead.stageId)}
                    </Badge>
                  )}
                  <Badge
                    variant="outline"
                    className="rounded-full text-[11px] capitalize"
                  >
                    {activeLead.source.replace(/_/g, " ")}
                  </Badge>
                </div>

                <LeadMetadataBadges metadata={activeLead.metadata} />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {activeDialPhone && (
                    <a
                      href={`tel:${activeDialPhone}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Call Parent
                    </a>
                  )}
                  {activeWaPhone.length === 10 && (
                    <a
                      href={`https://wa.me/91${activeWaPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 items-center justify-center rounded-md border border-success-border bg-success-subtle px-2.5 text-xs font-semibold text-success transition hover:brightness-95"
                    >
                      WhatsApp Parent
                    </a>
                  )}
                </div>
              </div>

              <EnquiryTimeline
                key={activeLead.id}
                enquiryId={activeLead.id}
                refreshKey={timelineKey}
              />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}