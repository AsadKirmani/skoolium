"use client";

import { useState } from "react";
import { FiCheckCircle, FiMessageCircle } from "react-icons/fi";

interface AdmissionFormProps {
  schoolId: string;
  schoolName: string;
  whatsapp?: string | null;
}

export default function AdmissionForm({
  schoolId,
  schoolName,
  whatsapp,
}: AdmissionFormProps) {
  const [form, setForm] = useState({
    studentName: "",
    parentName: "",
    phone: "",
    classApplyingFor: "",
    notes: "",
    website: "", // honeypot
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await fetch("/api/public/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, schoolId }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Could not submit enquiry");
      return;
    }

    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="bg-surface border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <FiCheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
        <h2 className="font-serif text-2xl font-bold text-primary">
          Enquiry Submitted Successfully
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Thank you for your interest in <strong>{schoolName}</strong>. Our admissions
          counselor will contact you shortly on <strong>{form.phone}</strong>.
        </p>

        {whatsapp && (
          <div className="pt-2">
            <a
              href={`https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
                `Hello, I just submitted an admission enquiry for ${form.studentName} (${form.classApplyingFor}).`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-md text-sm font-semibold hover:bg-emerald-700 transition"
            >
              <FiMessageCircle /> Chat on WhatsApp
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 shadow-xs"
    >
      {error && (
        <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5">
          {error}
        </div>
      )}

      {/* Hidden Honeypot */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={form.website}
        onChange={(e) => setForm({ ...form, website: e.target.value })}
        className="hidden"
      />

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Student Name *
          </label>
          <input
            type="text"
            required
            value={form.studentName}
            onChange={(e) => setForm({ ...form, studentName: e.target.value })}
            placeholder="e.g. Aarav Sharma"
            className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Parent / Guardian Name *
          </label>
          <input
            type="text"
            required
            value={form.parentName}
            onChange={(e) => setForm({ ...form, parentName: e.target.value })}
            placeholder="e.g. Rajesh Sharma"
            className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Phone / WhatsApp Number *
          </label>
          <input
            type="tel"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="10-digit mobile number"
            className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Class Applying For *
          </label>
          <input
            type="text"
            required
            value={form.classApplyingFor}
            onChange={(e) => setForm({ ...form, classApplyingFor: e.target.value })}
            placeholder="e.g. Nursery, Class I, Class IX"
            className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          Additional Message / Query (Optional)
        </label>
        <textarea
          rows={3}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Transport requirement, previous school, or preferred callback time..."
          className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-primary text-white py-3 rounded-md text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
      >
        {loading ? "Submitting Enquiry..." : "Submit Admission Enquiry"}
      </button>
    </form>
  );
}