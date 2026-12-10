"use client";

import { useState } from "react";

export interface DisclosureDoc {
  id: string;
  code: string;
  title: string;
  fileUrl: string;
  fileSizeLabel: string | null;
  displayOrder: number;
}

export function DisclosureManager({
  initialDocs,
}: {
  initialDocs: DisclosureDoc[];
}) {
  const [docs, setDocs] = useState<DisclosureDoc[]>(initialDocs);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [fileSizeLabel, setFileSizeLabel] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/disclosure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          title,
          fileUrl,
          fileSizeLabel: fileSizeLabel || null,
          displayOrder: Number(displayOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add document");

      setDocs((prev) =>
        [...prev, data.doc].sort(
          (a, b) =>
            a.displayOrder - b.displayOrder || a.code.localeCompare(b.code),
        ),
      );
      setCode("");
      setTitle("");
      setFileUrl("");
      setFileSizeLabel("");
      setDisplayOrder("0");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(
      `/api/admin/disclosure?id=${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      },
    );
    if (res.ok) {
      setDocs((prev) => prev.filter((d) => d.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-6"
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code (e.g. A.1)"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Document Title (e.g. Fire Safety NOC)"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm lg:col-span-2"
        />
        <input
          value={fileUrl}
          onChange={(e) => setFileUrl(e.target.value)}
          placeholder="PDF URL (https://...)"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm lg:col-span-2"
        />
        <div className="flex gap-2">
          <input
            value={fileSizeLabel}
            onChange={(e) => setFileSizeLabel(e.target.value)}
            placeholder="Size (1.2 MB)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={0}
            value={displayOrder}
            onChange={(e) => setDisplayOrder(e.target.value)}
            placeholder="Order"
            className="w-20 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex items-center justify-between sm:col-span-2 lg:col-span-6">
          {error ? <p className="text-sm text-red-600">{error}</p> : <span />}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? "Adding..." : "Add Document"}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">File</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docs.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  No disclosure documents added yet.
                </td>
              </tr>
            ) : (
              docs.map((doc) => (
                <tr key={doc.id}>
                  <td className="px-4 py-3 text-slate-500">
                    {doc.displayOrder}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {doc.code}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{doc.title}</td>
                  <td className="px-4 py-3">
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-blue-600 hover:underline"
                    >
                      View PDF{" "}
                      {doc.fileSizeLabel ? `(${doc.fileSizeLabel})` : ""}
                    </a>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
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
