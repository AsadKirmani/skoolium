"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/ui/overlays";
import { EnquiryTimeline } from "../enquiry-timeline";
import { AddEnquiryModal } from "./add-enquiry-modal";
import { CrmToolbar } from "./crm-toolbar";
import { LeadsTable } from "./leads-table";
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
    loading,
    error,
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

  return (
    <div className="space-y-5">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      <CrmToolbar
        counts={counts}
        quickFilter={quickFilter}
        onQuickFilterChange={setQuickFilter}
        search={search}
        onSearchChange={setSearch}
        stageFilter={stageFilter}
        onStageFilterChange={setStageFilter}
        stageOptions={stageOptions}
        canExport={canExport}
        onOpenAddModal={() => setAddModalOpen(true)}
      />

      <LeadsTable
        leads={filteredLeads}
        loading={loading}
        canAssign={canAssign}
        stageOptions={stageOptions}
        staffOptions={staffOptions}
        staffMap={staffMap}
        onPatchLead={patchLead}
        onSelectLead={setSelectedLeadId}
      />

      <AddEnquiryModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSubmitLead={createLead}
      />

      <Modal
        open={Boolean(activeLead)}
        onClose={() => setSelectedLeadId(null)}
        title={
          activeLead
            ? `Follow-up & Activity — ${activeLead.studentName}`
            : "Follow-up & Activity"
        }
        description={
          activeLead
            ? `Parent: ${activeLead.parentName} (${activeLead.phone})`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {activeLead && (
          <EnquiryTimeline
            key={activeLead.id}
            enquiryId={activeLead.id}
            refreshKey={timelineKey}
          />
        )}
      </Modal>
    </div>
  );
}