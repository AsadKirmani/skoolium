"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiPhone,
  FiMessageCircle,
  FiPlus,
  FiClock,
  FiSearch,
  FiDownload,
} from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Input, Select, DateInput } from "@/components/ui/form-controls";
import { Modal, Menu } from "@/components/ui/overlays";
import { EnquiryTimeline } from "./enquiry-timeline";

interface Stage {
  id: string;
  name: string;
  position: number;
}

interface StaffMember {
  id: string;
  name: string;
  role: string;
}

interface Lead {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  classApplyingFor: string;
  source: string;
  stageId: string | null;
  assignedTo: string | null;
  nextFollowUpAt: string | null;
  metadata?: Record<string, string | boolean | undefined> | null;
  createdAt: string;
}

type QuickFilter = "all" | "mine" | "due_today" | "overdue";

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

function getTodayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function CrmBoard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [schoolType, setSchoolType] = useState<"preschool" | "k12" | "college">(
    "k12",
  );
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    role: string;
  } | null>(null);

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [timelineKey, setTimelineKey] = useState(0);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    studentName: "",
    parentName: "",
    phone: "",
    classApplyingFor: "",
    source: "walk_in",
    nextFollowUpAt: "",
  });

  const canAssign =
    currentUser?.role === "school_admin" || currentUser?.role === "crm_manager";
  const canExport = currentUser?.role === "school_admin";

  useEffect(() => {
    let active = true;
    fetch("/api/admin/enquiries")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load data");
        return data;
      })
      .then((data) => {
        if (active) {
          setLeads(data.leads ?? []);
          setStages(
            (data.stages ?? []).sort(
              (a: Stage, b: Stage) => a.position - b.position,
            ),
          );
          setStaff(data.staff ?? []);
          setCurrentUser(data.currentUser ?? null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load CRM data",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function refreshLeads() {
    try {
      const res = await fetch("/api/admin/enquiries");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load data");
      setLeads(data.leads ?? []);
      setStages(
        (data.stages ?? []).sort(
          (a: Stage, b: Stage) => a.position - b.position,
        ),
      );
      setStaff(data.staff ?? []);
      setCurrentUser(data.currentUser ?? null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load CRM data");
    }
  }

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

  const todayStr = getTodayDateStr();

  const counts = useMemo(() => {
    let mine = 0;
    let dueToday = 0;
    let overdue = 0;

    for (const l of leads) {
      if (currentUser && l.assignedTo === currentUser.id) mine++;
      const fDate = toDateInputValue(l.nextFollowUpAt);
      if (fDate) {
        if (fDate === todayStr) dueToday++;
        else if (fDate < todayStr) overdue++;
      }
    }
    return { all: leads.length, mine, dueToday, overdue };
  }, [leads, currentUser, todayStr]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stageFilter !== "all" && lead.stageId !== stageFilter) return false;

      if (quickFilter === "mine") {
        if (!currentUser || lead.assignedTo !== currentUser.id) return false;
      } else if (quickFilter === "due_today") {
        if (toDateInputValue(lead.nextFollowUpAt) !== todayStr) return false;
      } else if (quickFilter === "overdue") {
        const fDate = toDateInputValue(lead.nextFollowUpAt);
        if (!fDate || fDate >= todayStr) return false;
      }

      if (!q) return true;
      return (
        lead.studentName.toLowerCase().includes(q) ||
        lead.parentName.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.classApplyingFor.toLowerCase().includes(q)
      );
    });
  }, [leads, search, stageFilter, quickFilter, currentUser, todayStr]);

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
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      setError(errData?.error || "Failed to create enquiry");
      return;
    }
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
      await refreshLeads();
    }
  }

  async function handlePatchLead(
    leadId: string,
    payload: {
      stageId?: string;
      assignedTo?: string | null;
      nextFollowUpAt?: string | null;
      remark?: string;
    },
  ) {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: leadId, ...payload }),
    });
    if (res.ok) {
      setTimelineKey((k) => k + 1);
      await refreshLeads();
    } else {
      const data = await res.json().catch(() => null);
      if (data?.error) setError(data.error);
    }
  }

  const activeLead = leads.find((l) => l.id === selectedLeadId) ?? null;

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Quick Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: `All (${counts.all})` },
            { key: "mine", label: `Assigned to Me (${counts.mine})` },
            { key: "due_today", label: `Due Today (${counts.dueToday})` },
            { key: "overdue", label: `Overdue (${counts.overdue})` },
          ] as const
        ).map((tab) => {
          const active = quickFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setQuickFilter(tab.key)}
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

      {/* Top Toolbar: Search + Stage Filter + Export + Add Lead */}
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
            onClick={() => setAddModalOpen(true)}
            leftIcon={<FiPlus className="w-4 h-4" />}
          >
            Add Enquiry
          </Button>
        </div>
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
              <th className="px-4 py-3">Assigned To</th>
              <th className="px-4 py-3">Next Follow-up</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  Loading enquiries...
                </td>
              </tr>
            ) : filteredLeads.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  No matching enquiries found.
                </td>
              </tr>
            ) : (
              filteredLeads.map((lead) => {
                const cleanPhone = lead.phone.replace(/\D/g, "").slice(-10);

                return (
                  <tr key={lead.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {lead.studentName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {lead.parentName} • {lead.phone}
                      </p>
                    </td>

                    <td className="px-4 py-3 font-medium text-slate-800">
                      <p>{lead.classApplyingFor}</p>
                      {lead.metadata && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {lead.metadata.childDob && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                              DOB: {String(lead.metadata.childDob)}
                            </span>
                          )}
                          {lead.metadata.trialClassRequested && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">
                              Trial Class
                            </span>
                          )}
                          {lead.metadata.previousSchool && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                              Prev: {String(lead.metadata.previousSchool)}
                            </span>
                          )}
                          {lead.metadata.lastQualification && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                              Qual: {String(lead.metadata.lastQualification)}
                            </span>
                          )}
                          {lead.metadata.entranceScore && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] text-indigo-700">
                              Score: {String(lead.metadata.entranceScore)}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 w-44">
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
                      {canAssign ? (
                        <Select
                          value={lead.assignedTo ?? ""}
                          onChange={(e) =>
                            handlePatchLead(lead.id, {
                              assignedTo: e.target.value || null,
                            })
                          }
                          options={staffOptions}
                          className="h-9 text-xs"
                        />
                      ) : (
                        <span className="text-xs text-slate-600">
                          {(lead.assignedTo
                            ? staffMap.get(lead.assignedTo)
                            : null) ?? "Unassigned"}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 w-40">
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
                                "noopener,noreferrer",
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
        <form
          id="add-enquiry-form"
          onSubmit={handleAddLead}
          className="space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              required
              label="Student Name"
              value={form.studentName}
              onChange={(e) =>
                setForm({ ...form, studentName: e.target.value })
              }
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
              onChange={(e) =>
                setForm({ ...form, classApplyingFor: e.target.value })
              }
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
              onChange={(e) =>
                setForm({ ...form, nextFollowUpAt: e.target.value })
              }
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
