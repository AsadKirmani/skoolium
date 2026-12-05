"use client";

import { useEffect, useState } from "react";
import {
  FiActivity,
  FiCalendar,
  FiFileText,
  FiMessageSquare,
  FiPhone,
  FiSend,
} from "react-icons/fi";

interface EnquiryLogItem {
  id: string;
  action: string;
  remark: string | null;
  createdAt: string;
  actorName: string | null;
}

const ACTION_META: Record<string, { label: string; icon: React.ReactNode }> = {
  call: { label: "Phone Call", icon: <FiPhone className="h-3.5 w-3.5" /> },
  whatsapp: { label: "WhatsApp", icon: <FiMessageSquare className="h-3.5 w-3.5" /> },
  visit: { label: "Campus Visit", icon: <FiCalendar className="h-3.5 w-3.5" /> },
  note: { label: "Note", icon: <FiFileText className="h-3.5 w-3.5" /> },
};

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function EnquiryTimeline({ enquiryId, refreshKey = 0 }: { enquiryId: string, refreshKey?: number }) {
  const [logs, setLogs] = useState<EnquiryLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<"note" | "call" | "whatsapp" | "visit">("call");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/admin/enquiries/${encodeURIComponent(enquiryId)}/logs`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load activity");
        if (active) setLogs(data.logs ?? []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Error loading logs");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [enquiryId, refreshKey]);

  async function handleAddLog(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setSaving(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}/logs`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, remark: note }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add log");

      setLogs((prev) => [data.log, ...prev]);
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save log");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Quick-add follow-up log */}
      <form
        onSubmit={handleAddLog}
        className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
      >
        <div className="flex flex-wrap gap-1.5">
          {(["call", "whatsapp", "visit", "note"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setAction(type)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                action === type
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {ACTION_META[type].icon}
              <span>{ACTION_META[type].label}</span>
            </button>
          ))}
        </div>

        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add follow-up summary (e.g. Parent asked for fee structure, will visit Saturday)..."
          required
          className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />

        <div className="flex items-center justify-between">
          {error ? <p className="text-xs text-red-600">{error}</p> : <span />}
          <button
            type="submit"
            disabled={saving || !note.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <FiSend className="h-3.5 w-3.5" />
            <span>{saving ? "Saving..." : "Log Activity"}</span>
          </button>
        </div>
      </form>

      {/* Activity Timeline */}
      {loading ? (
        <p className="py-6 text-center text-xs text-slate-500">
          Loading activity timeline...
        </p>
      ) : logs.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          No activity recorded for this lead yet.
        </p>
      ) : (
        <ol className="relative space-y-4 border-l border-slate-200 pl-5">
          {logs.map((item) => {
            const meta = ACTION_META[item.action] ?? {
              label: item.action.replace(/_/g, " "),
              icon: <FiActivity className="h-3.5 w-3.5" />,
            };

            return (
              <li key={item.id} className="relative">
                <span className="absolute -left-[29px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600">
                  {meta.icon}
                </span>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold capitalize text-slate-900">
                      {meta.label}
                    </span>
                    <span className="text-slate-400">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>

                  {item.remark && (
                    <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">
                      {item.remark}
                    </p>
                  )}

                  <p className="mt-1.5 text-[11px] text-slate-400">
                    By {item.actorName || "System"}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}