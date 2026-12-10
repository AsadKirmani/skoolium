"use client";

import { useEffect, useState } from "react";
import { FiPlus, FiTrash2, FiExternalLink } from "react-icons/fi";
import { Button } from "@/components/ui/custom-button";
import {
  Input,
  Select,
  DateInput,
  Toggle,
} from "@/components/ui/form-controls";
import { Modal, Menu } from "@/components/ui/overlays";

interface Notice {
  id: string;
  title: string;
  category: string;
  noticeDate: string;
  attachmentUrl: string | null;
  isPublished: boolean;
}

const NOTICE_CATEGORIES = [
  { label: "General", value: "General" },
  { label: "Admissions", value: "Admissions" },
  { label: "Exam", value: "Exam" },
  { label: "Holiday", value: "Holiday" },
  { label: "Event", value: "Event" },
];

export default function NoticesManager() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    title: "",
    category: "General",
    noticeDate: new Date().toISOString().slice(0, 10),
    attachmentUrl: "",
    isPublished: true,
  });

  async function loadNotices() {
    const res = await fetch("/api/admin/notices");
    if (res.ok) {
      const data = await res.json();
      setNotices(data.notices ?? []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/notices")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load notices");
        return data;
      })
      .then((data) => {
        if (active) setNotices(data.notices ?? []);
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load notices",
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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const res = await fetch("/api/admin/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const result = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(result.error || "Failed to publish notice");
      return;
    }

    setForm({
      title: "",
      category: "General",
      noticeDate: new Date().toISOString().slice(0, 10),
      attachmentUrl: "",
      isPublished: true,
    });
    setAddModalOpen(false);
    loadNotices();
  }

  async function handleTogglePublish(notice: Notice, nextState: boolean) {
    const res = await fetch("/api/admin/notices", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: notice.id, isPublished: nextState }),
    });

    if (res.ok) {
      setNotices((prev) =>
        prev.map((item) =>
          item.id === notice.id ? { ...item, isPublished: nextState } : item,
        ),
      );
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this notice permanently?")) return;

    const res = await fetch("/api/admin/notices", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });

    if (res.ok) {
      setNotices((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button
          onClick={() => {
            setError("");
            setAddModalOpen(true);
          }}
          leftIcon={<FiPlus className="w-4 h-4" />}
        >
          New Notice
        </Button>
      </div>

      <div
        style={{ borderRadius: "var(--radius, 0.375rem)" }}
        className="bg-white border border-slate-200 overflow-x-auto"
      >
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Notice Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Published</th>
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
                  Loading notices...
                </td>
              </tr>
            ) : notices.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  No notices published yet. Click &ldquo;New Notice&rdquo; to
                  create one.
                </td>
              </tr>
            ) : (
              notices.map((notice) => (
                <tr key={notice.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">
                      {notice.title}
                    </p>
                    {notice.attachmentUrl && (
                      <a
                        href={notice.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 mt-0.5"
                      >
                        <span>Attachment</span>
                        <FiExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      style={{ borderRadius: "var(--radius, 0.375rem)" }}
                      className="inline-block px-2.5 py-0.5 text-xs font-semibold bg-slate-100 text-slate-700"
                    >
                      {notice.category}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                    {notice.noticeDate}
                  </td>

                  <td className="px-4 py-3">
                    <Toggle
                      checked={notice.isPublished}
                      onChange={(checked) =>
                        handleTogglePublish(notice, checked)
                      }
                      label={notice.isPublished ? "Live" : "Hidden"}
                    />
                  </td>

                  <td className="px-4 py-3 text-right">
                    <Menu
                      items={[
                        ...(notice.attachmentUrl
                          ? [
                              {
                                label: "Open Attachment",
                                icon: <FiExternalLink />,
                                onClick: () => {
                                  window.open(
                                    notice.attachmentUrl!,
                                    "_blank",
                                    "noopener,noreferrer",
                                  );
                                },
                              },
                            ]
                          : []),
                        {
                          label: "Delete Notice",
                          icon: <FiTrash2 />,
                          danger: true,
                          onClick: () => handleDelete(notice.id),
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

      {/* Create Notice Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Publish School Notice"
        description="Announcements appear on the public homepage notice board."
        maxWidthClass="max-w-lg"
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
              form="add-notice-form"
              loading={saving}
            >
              Publish Notice
            </Button>
          </>
        }
      >
        <form
          id="add-notice-form"
          onSubmit={handleCreate}
          className="space-y-4"
        >
          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {error}
            </div>
          )}

          <Input
            required
            label="Notice Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Half-Yearly Examination Schedule 2026"
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              options={NOTICE_CATEGORIES}
            />
            <DateInput
              required
              label="Notice Date"
              value={form.noticeDate}
              onChange={(e) => setForm({ ...form, noticeDate: e.target.value })}
            />
          </div>

          <Input
            label="PDF or Circular Link (Optional)"
            value={form.attachmentUrl}
            onChange={(e) =>
              setForm({ ...form, attachmentUrl: e.target.value })
            }
            placeholder="https://... or /docs/circular.pdf"
          />

          <div className="pt-1">
            <Toggle
              checked={form.isPublished}
              onChange={(checked) => setForm({ ...form, isPublished: checked })}
              label="Publish immediately"
              description="Make this notice visible on the public website right away"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
