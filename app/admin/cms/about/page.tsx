"use client";

import { useEffect, useState } from "react";
import { FiSave } from "react-icons/fi";

interface AboutFormState {
  history: string;
  vision: string;
  mission: string;
  principalName: string;
  principalTitle: string;
  principalPhotoUrl: string;
  principalMessage: string;
}

const INITIAL_STATE: AboutFormState = {
  history: "",
  vision: "",
  mission: "",
  principalName: "",
  principalTitle: "Principal",
  principalPhotoUrl: "",
  principalMessage: "",
};

export default function AboutCmsPage() {
  const [form, setForm] = useState<AboutFormState>(INITIAL_STATE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

   useEffect(() => {
    let active = true;

    async function loadAbout() {
      try {
        const res = await fetch("/api/admin/about");
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Unable to load About content.");
        }

        const about = data.about ?? {};

        const loadedForm: AboutFormState = {
          history: about.history ?? "",
          vision: about.vision ?? "",
          mission: about.mission ?? "",
          principalName: about.principalName ?? "",
          principalTitle: about.principalTitle ?? "Principal",
          principalPhotoUrl: about.principalPhotoUrl ?? "",
          principalMessage: about.principalMessage ?? "",
        };

        if (active) {
          setForm(loadedForm);
        }
      } catch (error) {
        if (active) {
          setMessage({
            type: "error",
            text:
              error instanceof Error
                ? error.message
                : "Unable to load About content.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAbout();

    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const { ...about } = form;

    const res = await fetch("/api/admin/about", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ about }),
    });

    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setMessage({ type: "error", text: data.error || "Failed to save" });
      return;
    }
    setMessage({ type: "success", text: "About Us & Map settings saved." });
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">About Us</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage institution history, vision &amp; mission, principal&apos;s
            message.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer w-fit"
        >
          <FiSave /> {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {message && (
        <div
          className={`text-xs px-3.5 py-2.5 rounded-md border ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* 1. History, Vision & Mission */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">
          Institution Overview
        </h2>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            About / History
          </label>
          <textarea
            rows={4}
            value={form.history}
            onChange={(e) => setForm({ ...form, history: e.target.value })}
            placeholder="Write about the institution's founding year, heritage, and core values..."
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Our Vision
            </label>
            <textarea
              rows={3}
              value={form.vision}
              onChange={(e) => setForm({ ...form, vision: e.target.value })}
              placeholder="Institution vision statement..."
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Our Mission
            </label>
            <textarea
              rows={3}
              value={form.mission}
              onChange={(e) => setForm({ ...form, mission: e.target.value })}
              placeholder="Institution mission statement..."
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 2. Principal / Director's Message */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">
          Principal / Director&apos;s Message
        </h2>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Name
            </label>
            <input
              value={form.principalName}
              onChange={(e) =>
                setForm({ ...form, principalName: e.target.value })
              }
              placeholder="e.g. Dr. Rajesh Sharma"
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title / Designation
            </label>
            <input
              value={form.principalTitle}
              onChange={(e) =>
                setForm({ ...form, principalTitle: e.target.value })
              }
              placeholder="Principal / Director"
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Photo URL
            </label>
            <input
              value={form.principalPhotoUrl}
              onChange={(e) =>
                setForm({ ...form, principalPhotoUrl: e.target.value })
              }
              placeholder="https://... or /images/..."
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Message
          </label>
          <textarea
            rows={5}
            value={form.principalMessage}
            onChange={(e) =>
              setForm({ ...form, principalMessage: e.target.value })
            }
            placeholder="Write the Principal or Director's message to parents and students..."
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
          />
        </div>
      </section>
    </form>
  );
}
