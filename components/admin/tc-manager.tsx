"use client";

import { useEffect, useMemo, useState } from "react";
import { FiPlus, FiTrash2, FiExternalLink, FiSearch } from "react-icons/fi";
import { Button } from "@/components/ui/custom-button";
import { Input, DateInput, Toggle } from "@/components/ui/form-controls";
import { Modal, Menu } from "@/components/ui/overlays";
import { FileUploadInput } from "../ui/file-upload-input";

interface TcRecord {
  id: string;
  tcNumber: string;
  admissionNo: string;
  studentName: string;
  fatherName: string;
  classLastStudied: string;
  issueDate: string;
  fileUrl: string | null;
  isVerified: boolean;
}

export default function TcManager() {
  const [records, setRecords] = useState<TcRecord[]>([]);
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    tcNumber: "",
    admissionNo: "",
    studentName: "",
    fatherName: "",
    classLastStudied: "",
    issueDate: new Date().toISOString().slice(0, 10),
    fileUrl: "",
    isVerified: true,
  });

  async function loadRecords() {
    const res = await fetch("/api/admin/tc");
    if (res.ok) {
      const data = await res.json();
      setRecords(data.records ?? []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/tc")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load records");
        return data;
      })
      .then((data) => {
        if (active) setRecords(data.records ?? []);
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load records",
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

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.tcNumber.toLowerCase().includes(q) ||
        r.admissionNo.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.fatherName.toLowerCase().includes(q),
    );
  }, [records, query]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const res = await fetch("/api/admin/tc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const result = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(result.error || "Failed to save TC record");
      return;
    }

    setForm({
      tcNumber: "",
      admissionNo: "",
      studentName: "",
      fatherName: "",
      classLastStudied: "",
      issueDate: new Date().toISOString().slice(0, 10),
      fileUrl: "",
      isVerified: true,
    });
    setModalOpen(false);
    loadRecords();
  }

  async function handleToggleVerified(record: TcRecord, nextVerified: boolean) {
    const res = await fetch("/api/admin/tc", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: record.id, isVerified: nextVerified }),
    });

    if (res.ok) {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === record.id ? { ...item, isVerified: nextVerified } : item,
        ),
      );
    }
  }
  async function handleOpenTcPdf(tcId: string) {
    const res = await fetch(`/api/admin/tc/${tcId}/file`, {
      credentials: "same-origin",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.url) {
      setError(data?.error || "Could not open TC file");
      return;
    }
    window.open(data.url, "_blank", "noopener,noreferrer");
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this TC record?")) return;

    const res = await fetch("/api/admin/tc", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });

    if (res.ok) {
      setRecords((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search TC no., admission no., student..."
            className="pl-9"
          />
          <FiSearch className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        <Button
          onClick={() => {
            setError("");
            setModalOpen(true);
          }}
          leftIcon={<FiPlus className="w-4 h-4" />}
        >
          Add TC Record
        </Button>
      </div>

      <div
        style={{ borderRadius: "var(--radius, 0.375rem)" }}
        className="bg-white border border-slate-200 overflow-x-auto"
      >
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">TC / Admission No.</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Class &amp; Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  Loading records...
                </td>
              </tr>
            ) : filteredRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  No Transfer Certificate records found.
                </td>
              </tr>
            ) : (
              filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-bold text-slate-900">
                      {rec.tcNumber}
                    </p>
                    <p className="text-xs text-slate-500">
                      Adm: {rec.admissionNo}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">
                      {rec.studentName}
                    </p>
                    <p className="text-xs text-slate-500">
                      S/o, D/o {rec.fatherName}
                    </p>
                  </td>

                  <td className="px-4 py-3 text-xs text-slate-700">
                    <p className="font-medium">{rec.classLastStudied}</p>
                    <p className="text-slate-500 mt-0.5">{rec.issueDate}</p>
                  </td>

                  <td className="px-4 py-3">
                    <Toggle
                      checked={rec.isVerified}
                      onChange={(checked) => handleToggleVerified(rec, checked)}
                      label={rec.isVerified ? "Verified" : "Unverified"}
                    />
                  </td>

                  <td className="px-4 py-3 text-right">
                    <Menu
                      items={[
                        ...(rec.fileUrl
                          ? [
                              {
                                label: "Open TC Document",
                                icon: <FiExternalLink />,
                                onClick: () => {
                                  handleOpenTcPdf(rec.id)
                                },
                              },
                            ]
                          : []),
                        {
                          label: "Delete Record",
                          icon: <FiTrash2 />,
                          danger: true,
                          onClick: () => handleDelete(rec.id),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add TC Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Transfer Certificate Record"
        description="Published records can be verified by parents and institutions."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" form="add-tc-form" loading={saving}>
              Save TC Record
            </Button>
          </>
        }
      >
        <form id="add-tc-form" onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              required
              label="TC Number"
              value={form.tcNumber}
              onChange={(e) => setForm({ ...form, tcNumber: e.target.value })}
              placeholder="TC/2026/001"
            />
            <Input
              required
              label="Admission Number"
              value={form.admissionNo}
              onChange={(e) =>
                setForm({ ...form, admissionNo: e.target.value })
              }
              placeholder="ADM-101"
            />
            <Input
              required
              label="Student Name"
              value={form.studentName}
              onChange={(e) =>
                setForm({ ...form, studentName: e.target.value })
              }
              placeholder="Riya Verma"
            />
            <Input
              required
              label="Father's Name"
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              placeholder="Anil Verma"
            />
            <Input
              required
              label="Class Last Studied"
              value={form.classLastStudied}
              onChange={(e) =>
                setForm({ ...form, classLastStudied: e.target.value })
              }
              placeholder="Class X"
            />
            <DateInput
              required
              label="Issue Date"
              value={form.issueDate}
              onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
            />
          </div>

          <Input
            label="TC PDF URL (Optional)"
            value={form.fileUrl}
            onChange={(e) => setForm({ ...form, fileUrl: e.target.value })}
            placeholder="https://... or /tc/tc-001.pdf"
          />
          <FileUploadInput
            label="Transfer Certificate PDF"
            purpose="tc"
            value={form.fileUrl}
            onChange={(objectKey) =>
              setForm((prev) => ({ ...prev, fileUrl: objectKey }))
            }
          />

          <div className="pt-1">
            <Toggle
              checked={form.isVerified}
              onChange={(checked) => setForm({ ...form, isVerified: checked })}
              label="Mark as Verified"
              description="Allow this certificate to show as verified on public lookup"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
