"use client";

import { useState } from "react";
import { FiCheckCircle } from "react-icons/fi";
import { Input, Textarea } from "@/components/ui/form-controls";
import { Button } from "../ui/button";

interface AdmissionFormProps {
  schoolId: string;
  schoolName: string;
}

export default function AdmissionForm({
  schoolId,
  schoolName,
}: AdmissionFormProps) {
  const [form, setForm] = useState({
    studentName: "",
    parentName: "",
    phone: "",
    classApplyingFor: "",
    notes: "",
    website: "", // honeypot field
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const res = await fetch("/api/public/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        schoolId,
        studentName: form.studentName,
        parentName: form.parentName,
        phone: form.phone,
        classApplyingFor: form.classApplyingFor,
        notes: form.notes,
        website: form.website,
      }),
    });

    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(
        data.error || "Could not submit your enquiry. Please try again.",
      );
      return;
    }

    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div
        style={{ borderRadius: "var(--radius, 0.375rem)" }}
        className="border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-3"
      >
        <FiCheckCircle
          style={{ color: "var(--primary, #112b4f)" }}
          className="w-8 h-8 mx-auto"
        />
        <h2
          style={{
            color: "var(--primary, #112b4f)",
            fontFamily: "var(--font-heading), serif",
          }}
          className="text-lg font-bold"
        >
          Enquiry Submitted
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
          Thank you for contacting{" "}
          <strong className="text-slate-900">{schoolName}</strong>. Our
          admissions desk will reach out shortly.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setSubmitted(false);
            setForm({
              studentName: "",
              parentName: "",
              phone: "",
              classApplyingFor: "",
              notes: "",
              website: "",
            });
          }}
          className="mt-2"
        >
          Submit Another Enquiry
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="text-xs text-red-700 bg-red-50 border border-red-200 px-4 py-3"
        >
          {error}
        </div>
      )}

      {/* Honeypot field */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={form.website}
        onChange={(e) => setForm({ ...form, website: e.target.value })}
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid sm:grid-cols-2 gap-4">
        <Input
          required
          label="Student Name"
          value={form.studentName}
          onChange={(e) => setForm({ ...form, studentName: e.target.value })}
          placeholder="Enter student name"
        />

        <Input
          required
          label="Parent / Guardian Name"
          value={form.parentName}
          onChange={(e) => setForm({ ...form, parentName: e.target.value })}
          placeholder="Enter parent or guardian name"
        />

        <Input
          required
          type="tel"
          label="Phone / WhatsApp Number"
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
          placeholder="Nursery, Class I, Class VI..."
        />
      </div>

      <Textarea
        rows={3}
        label="Additional Notes (Optional)"
        value={form.notes}
        onChange={(e) => setForm({ ...form, notes: e.target.value })}
        placeholder="Any questions regarding transport, timings, or admission process..."
      />

      <Button type="submit" loading={submitting} className="w-full">
        {submitting ? "Submitting Enquiry..." : "Submit Admission Enquiry"}
      </Button>
    </form>
  );
}
