"use client";

import { useMemo, useState } from "react";
import type { UserRole } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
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
  AdminPage,
  TableSkeleton,
} from "@/components/admin/shared";
import { EnquiryTimeline } from "./enquiry-timeline";
import { AddEnquiryModal } from "./add-enquiry-modal";
import { CrmToolbar } from "./admissions-toolbar";
import { LeadMetadataBadges, LeadsTable } from "./enquiries-table";
import { useCrmLeads } from "./use-enquiries";

export default function AdmissionsBoard() {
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
  const [selectedEnquiryId, setSelectedEnquiryId] = useState<string | null>(
    null,
  );

  const userRole = currentUser?.role as UserRole | undefined;

  const canCreate = Boolean(
    userRole && hasPermission(userRole, "crm.enquiries.create"),
  );
  const canAssign = Boolean(
    userRole && hasPermission(userRole, "crm.enquiries.assign"),
  );
  const canExport = Boolean(
    userRole && hasPermission(userRole, "crm.enquiries.export"),
  );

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

  const activeEnquiry = leads.find((l) => l.id === selectedEnquiryId) ?? null;
  const activeDialPhone = activeEnquiry?.phone.replace(/[^0-9+]/g, "") ?? "";
  const activeWaPhone =
    activeEnquiry?.phone.replace(/\D/g, "").slice(-10) ?? "";

  const hasActiveFilters =
    search.trim() !== "" || stageFilter !== "all" || quickFilter !== "all";

  return (
    <AdminPage
      title="Admission Enquiries"
      description="Track student enquiries, update admission stages, assign counsellors, and log parent follow-ups."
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
          {canCreate && (
            <Button type="button" onClick={() => setAddModalOpen(true)}>
              Add Enquiry
            </Button>
          )}
        </>
      }
    >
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
          description="Walk-in, phone, and website enquiries will appear here for stage tracking and parent follow-ups."
          action={
            canCreate ? (
              <Button type="button" onClick={() => setAddModalOpen(true)}>
                Add First Enquiry
              </Button>
            ) : undefined
          }
        />
      ) : filteredLeads.length === 0 ? (
        <EmptyState
          icon={<Search />}
          title="No matching enquiries"
          description="Try clearing your search query, admission stage, or follow-up filter."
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
        <div className="min-w-0 space-y-4">
          <LeadsTable
            leads={filteredLeads}
            patchingId={patchingId}
            canAssign={canAssign}
            stageOptions={stageOptions}
            stageMap={stageMap}
            staffOptions={staffOptions}
            staffMap={staffMap}
            onPatchLead={patchLead}
            onSelectLead={setSelectedEnquiryId}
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
        open={Boolean(activeEnquiry)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedEnquiryId(null);
        }}
      >
        <SheetContent side="right" className="flex w-full flex-col sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle>
              {activeEnquiry ? activeEnquiry.studentName : "Enquiry Activity"}
            </SheetTitle>
            {activeEnquiry && (
              <SheetDescription>
                Parent: {activeEnquiry.parentName} • {activeEnquiry.phone}
              </SheetDescription>
            )}
          </SheetHeader>

          {activeEnquiry && (
            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
              <div className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="secondary"
                    className="rounded-full text-[11px] font-medium"
                  >
                    {activeEnquiry.classApplyingFor}
                  </Badge>
                  {activeEnquiry.stageId &&
                    stageMap.get(activeEnquiry.stageId) && (
                      <Badge
                        variant="outline"
                        className="rounded-full text-[11px] font-medium"
                      >
                        {stageMap.get(activeEnquiry.stageId)}
                      </Badge>
                    )}
                  <Badge
                    variant="outline"
                    className="rounded-full text-[11px] capitalize"
                  >
                    {activeEnquiry.source.replace(/_/g, " ")}
                  </Badge>
                </div>

                <LeadMetadataBadges metadata={activeEnquiry.metadata} />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {activeDialPhone && (
                    <a
                      href={`tel:${activeDialPhone}`}
                      className={`${buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })} flex-1 sm:flex-initial`}
                    >
                      Call Parent
                    </a>
                  )}
                  {activeWaPhone.length === 10 && (
                    <a
                      href={`https://wa.me/91${activeWaPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 flex-1 items-center justify-center rounded-md border border-success-border bg-success-subtle px-2.5 text-xs font-semibold text-success transition hover:brightness-95 sm:flex-initial"
                    >
                      WhatsApp Parent
                    </a>
                  )}
                </div>
              </div>

              <EnquiryTimeline
                key={activeEnquiry.id}
                enquiryId={activeEnquiry.id}
                refreshKey={timelineKey}
              />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AdminPage>
  );
}
