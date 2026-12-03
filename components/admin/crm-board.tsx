"use client";

import { useEffect, useState } from "react";
import { FiPhone, FiMessageCircle, FiPlus } from "react-icons/fi";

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
  createdAt: string;
}

export default function CrmBoard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    studentName: "",
    parentName: "",
    phone: "",
    classApplyingFor: "",
    source: "walk_in",
  });

  async function loadData() {
    const res = await fetch("/api/admin/enquiries");
    if (res.ok) {
      const data = await res.json();
      setLeads(data.leads);
      setStages(data.stages.sort((a: Stage, b: Stage) => a.position - b.position));
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAddLead(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm({ studentName: "", parentName: "", phone: "", classApplyingFor: "", source: "walk_in" });
      setShowForm(false);
      loadData();
    }
  }

  async function handleStageChange(leadId: string, stageId: string) {
    await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: leadId, stageId }),
    });
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stageId } : l)));
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <FiPlus /> {showForm ? "Cancel" : "Add Walk-in / Call Lead"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAddLead}
          className="bg-white border border-slate-200 rounded-lg p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            required
            placeholder="Student Name"
            value={form.studentName}
            onChange={(e) => setForm({ ...form, studentName: e.target.value })}
            className="border border-slate-300 rounded px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Parent Name"
            value={form.parentName}
            onChange={(e) => setForm({ ...form, parentName: e.target.value })}
            className="border border-slate-300 rounded px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Phone (10 digits)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="border border-slate-300 rounded px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Class (e.g. Nursery, VI)"
            value={form.classApplyingFor}
            onChange={(e) => setForm({ ...form, classApplyingFor: e.target.value })}
            className="border border-slate-300 rounded px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="bg-emerald-700 text-white rounded px-4 py-2 text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
          >
            Save Lead
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Student / Parent</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Pipeline Stage</th>
              <th className="px-4 py-3 text-right">Quick Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {leads.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                  No enquiries yet. Add a walk-in lead or submit from the public website.
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{lead.studentName}</p>
                    <p className="text-xs text-slate-500">
                      {lead.parentName} • {lead.phone}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-medium">{lead.classApplyingFor}</td>
                  <td className="px-4 py-3">
                    <span className="text-[11px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {lead.source}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={lead.stageId ?? ""}
                      onChange={(e) => handleStageChange(lead.id, e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1 text-xs bg-white"
                    >
                      {stages.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <a
                        href={`tel:${lead.phone}`}
                        className="p-2 rounded border border-slate-200 hover:bg-slate-100 text-slate-700"
                        title="Call Parent"
                      >
                        <FiPhone />
                      </a>
                      <a
                        href={`https://wa.me/91${lead.phone.replace(/\D/g, "").slice(-10)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                        title="WhatsApp Parent"
                      >
                        <FiMessageCircle />
                      </a>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}