"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiPhone,
  FiMessageCircle,
  FiPlus,
  FiClock,
  FiSearch,
} from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Input, Select, DateInput } from "@/components/ui/form-controls";
import { Modal, Menu } from "@/components/ui/overlays";

interface Stage {
  id: string;
  name: string;
  position: number;
}

interface Lead {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  classApplyingFor: string;
  source: string;
  stageId: string | null;
  nextFollowUpAt: string | null;
  createdAt: string;
}

interface EnquiryLog {
  id: string;
  enquiryId: string;
  action: string;
  remark: string;
  createdAt: string;
}

const SOURCE_OPTIONS = [
  { label: "Walk-in", value: "walk_in" },
  { label: "Phone Call", value: "call" },
  { label: "WhatsApp", value: "whatsapp" },
  { label: "Website", value: "website" },
  { label: "Referral", value: "referral" },
];

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function CrmBoard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [logs, setLogs] = useState<EnquiryLog[]>([]);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [remarkInput, setRemarkInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [addingLog, setAddingLog] = useState(false);

  const [form, setForm] = useState({
    studentName: "",
    parentName: "",
    phone: "",
    classApplyingFor: "",
    source: "walk_in",
    nextFollowUpAt: "",
  });

  async function loadData() {
    const res = await fetch("/api/admin/enquiries");
    if (res.ok) {
      const data = await res.json();
      setLeads(data.leads ?? []);
      setStages(
        (data.stages ?? []).sort((a: Stage, b: Stage) => a.position - b.position)
      );
      setLogs(data.logs ?? []);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const stageOptions = useMemo(
    () => stages.map((st) => ({ label: st.name, value: st.id })),
    [stages]
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stageFilter !== "all" && lead.stageId !== stageFilter) return false;
      if (!q) return true;
      return (
        lead.studentName.toLowerCase().includes(q) ||
        lead.parentName.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.classApplyingFor.toLowerCase().includes(q)
      );
    });
  }, [leads, search, stageFilter]);

  async function handleAddLead(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    const res = await fetch("/api/admin/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        nextFollowUpAt: form.nextFollowUpAt
          ? new Date(form.nextFollowUpAt).toISOString()
          : null,
      }),
    });

    setSubmitting(false);
    if (res.ok) {
      setForm({
        studentName: "",
        parentName: "",
        phone: "",
        classApplyingFor: "",
        source: "walk_in",
        nextFollowUpAt: "",
      });
      setAddModalOpen(false);
      loadData();
    }
  }

  async function handlePatchLead(
    leadId: string,
    payload: {
      stageId?: string;
      nextFollowUpAt?: string | null;
      remark?: string;
    }
  ) {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: leadId, ...payload }),
    });
    if (res.ok) {
      await loadData();
    }
  }

  async function handleSaveRemark(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLeadId || !remarkInput.trim()) return;
    setAddingLog(true);
    await handlePatchLead(selectedLeadId, { remark: remarkInput.trim() });
    setAddingLog(false);
    setRemarkInput("");
  }

  const activeLead = leads.find((l) => l.id === selectedLeadId) ?? null;
  const activeLeadLogs = logs.filter((log) => log.enquiryId === selectedLeadId);

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Search + Stage Filter + Add Lead */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative w-full sm:w-64">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, parent, phone..."
              className="pl-9"
            />
            <FiSearch className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          <div className="w-full sm:w-48">
            <Select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              options={[{ label: "All Stages", value: "all" }, ...stageOptions]}
            />
          </div>
        </div>

        <Button
          onClick={() => setAddModalOpen(true)}
          leftIcon={<FiPlus className="w-4 h-4" />}
        >
          Add Enquiry
        </Button>
      </div>

      {/* Leads Table */}
      <div
        style={{ borderRadius: "var(--radius, 0.375rem)" }}
        className="bg-white border border-slate-200 overflow-x-auto"
      >
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Student / Parent</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Pipeline Stage</th>
              <th className="px-4 py-3">Next Follow-up</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredLeads.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                  No matching enquiries found.
                </td>
              </tr>
            ) : (
              filteredLeads.map((lead) => {
                const cleanPhone = lead.phone.replace(/\D/g, "").slice(-10);

                return (
                  <tr key={lead.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{lead.studentName}</p>
                      <p className="text-xs text-slate-500">
                        {lead.parentName} • {lead.phone}
                      </p>
                    </td>

                    <td className="px-4 py-3 font-medium text-slate-800">
                      {lead.classApplyingFor}
                    </td>

                    <td className="px-4 py-3 w-48">
                      <Select
                        value={lead.stageId ?? ""}
                        onChange={(e) =>
                          handlePatchLead(lead.id, { stageId: e.target.value })
                        }
                        options={stageOptions}
                        className="h-9 text-xs"
                      />
                    </td>

                    <td className="px-4 py-3 w-44">
                      <DateInput
                        value={toDateInputValue(lead.nextFollowUpAt)}
                        onChange={(e) =>
                          handlePatchLead(lead.id, {
                            nextFollowUpAt: e.target.value
                              ? new Date(e.target.value).toISOString()
                              : null,
                          })
                        }
                        className="h-9 text-xs"
                      />
                    </td>

                    <td className="px-4 py-3 text-right">
                      <Menu
                        items={[
                          {
                            label: "View Follow-up Logs",
                            icon: <FiClock />,
                            onClick: () => setSelectedLeadId(lead.id),
                          },
                          {
                            label: "Call Parent",
                            icon: <FiPhone />,
                            onClick: () => {
                              window.location.href = `tel:${lead.phone}`;
                            },
                          },
                          {
                            label: "WhatsApp Parent",
                            icon: <FiMessageCircle />,
                            onClick: () => {
                              window.open(
                                `https://wa.me/91${cleanPhone}`,
                                "_blank",
                                "noopener,noreferrer"
                              );
                            },
                          },
                        ]}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Lead Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Walk-in or Call Enquiry"
        description="Create a new admission lead directly inside your school CRM."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAddModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              form="add-enquiry-form"
              loading={submitting}
            >
              Save Enquiry
            </Button>
          </>
        }
      >
        <form id="add-enquiry-form" onSubmit={handleAddLead} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              required
              label="Student Name"
              value={form.studentName}
              onChange={(e) => setForm({ ...form, studentName: e.target.value })}
              placeholder="Aarav Sharma"
            />
            <Input
              required
              label="Parent Name"
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              placeholder="Rajesh Sharma"
            />
            <Input
              required
              label="Phone Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="9876543210"
            />
            <Input
              required
              label="Class Applying For"
              value={form.classApplyingFor}
              onChange={(e) => setForm({ ...form, classApplyingFor: e.target.value })}
              placeholder="Nursery / Class VI"
            />
            <Select
              label="Enquiry Source"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              options={SOURCE_OPTIONS}
            />
            <DateInput
              label="Next Follow-up Date"
              value={form.nextFollowUpAt}
              onChange={(e) => setForm({ ...form, nextFollowUpAt: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Follow-up & Audit Logs Modal */}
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
        <div className="space-y-4">
          <form onSubmit={handleSaveRemark} className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                label="Add Note or Call Summary"
                value={remarkInput}
                onChange={(e) => setRemarkInput(e.target.value)}
                placeholder="Spoke with parent, campus visit booked..."
              />
            </div>
            <Button type="submit" loading={addingLog} className="shrink-0">
              Add Log
            </Button>
          </form>

          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {activeLeadLogs.length === 0 ? (
              <p className="py-4 text-xs text-slate-400 text-center">
                No activity logs recorded yet.
              </p>
            ) : (
              activeLeadLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="py-2.5 flex items-start justify-between gap-4 text-xs"
                >
                  <div>
                    <span className="font-bold uppercase tracking-wider text-slate-600 mr-2">
                      [{entry.action}]
                    </span>
                    <span className="text-slate-800">{entry.remark}</span>
                  </div>
                  <span className="text-slate-400 shrink-0">
                    {new Date(entry.createdAt).toLocaleString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}