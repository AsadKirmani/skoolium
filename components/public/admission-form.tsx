"use client";

import { useState } from "react";
import { FiCheckCircle } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SchoolType } from "@/types/school";

interface AdmissionFormProps {
  schoolId: string;
  schoolName: string;
  schoolType?: SchoolType;
}

const FORM_COPY: Record<
  SchoolType,
  {
    studentLabel: string;
    studentPlaceholder: string;
    parentLabel: string;
    parentPlaceholder: string;
    programLabel: string;
    programPlaceholder: string;
    notesPlaceholder: string;
  }
> = {
  preschool: {
    studentLabel: "Child's Name",
    studentPlaceholder: "Enter child's name",
    parentLabel: "Parent / Guardian Name",
    parentPlaceholder: "Enter parent or guardian name",
    programLabel: "Programme Applying For",
    programPlaceholder: "Playgroup, Nursery, LKG, UKG, Daycare...",
    notesPlaceholder:
      "Any questions regarding daycare timings, age criteria, or pickup-drop...",
  },
  k12: {
    studentLabel: "Student Name",
    studentPlaceholder: "Enter student name",
    parentLabel: "Parent / Guardian Name",
    parentPlaceholder: "Enter parent or guardian name",
    programLabel: "Class Applying For",
    programPlaceholder: "Nursery, Class I, Class VI, Class XI...",
    notesPlaceholder:
      "Any questions regarding transport, timings, or admission process...",
  },
  college: {
    studentLabel: "Applicant Name",
    studentPlaceholder: "Enter applicant's full name",
    parentLabel: "Father / Guardian Name",
    parentPlaceholder: "Enter father or guardian name",
    programLabel: "Course Applying For",
    programPlaceholder: "B.Tech CSE, BCA, BBA, MBA...",
    notesPlaceholder:
      "Any questions regarding hostel, scholarships, or entrance eligibility...",
  },
};

const INITIAL_FORM = {
  studentName: "",
  parentName: "",
  phone: "",
  classApplyingFor: "",
  notes: "",
  website: "", // honeypot
  // Category-specific
  childDob: "",
  trialClassRequested: false,
  previousSchool: "",
  lastQualification: "",
  entranceScore: "",
};

export default function AdmissionForm({
  schoolId,
  schoolName,
  schoolType = "k12",
}: AdmissionFormProps) {
  const copy = FORM_COPY[schoolType];

  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const details =
      schoolType === "preschool"
        ? {
            childDob: form.childDob || undefined,
            trialClassRequested: form.trialClassRequested,
          }
        : schoolType === "college"
          ? {
              lastQualification: form.lastQualification.trim() || undefined,
              entranceScore: form.entranceScore.trim() || undefined,
            }
          : {
              previousSchool: form.previousSchool.trim() || undefined,
            };

    const res = await fetch("/api/public/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentName: form.studentName,
        parentName: form.parentName,
        phone: form.phone,
        classApplyingFor: form.classApplyingFor,
        notes: form.notes,
        website: form.website,
        details,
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
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setSubmitted(false);
            setForm(INITIAL_FORM);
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
        <div className="space-y-1.5">
          <Label htmlFor="admission-student">
            {copy.studentLabel} <span className="text-red-600">*</span>
          </Label>
          <Input
            id="admission-student"
            required
            value={form.studentName}
            onChange={(e) => setForm({ ...form, studentName: e.target.value })}
            placeholder={copy.studentPlaceholder}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="admission-parent">
            {copy.parentLabel} <span className="text-red-600">*</span>
          </Label>
          <Input
            id="admission-parent"
            required
            value={form.parentName}
            onChange={(e) => setForm({ ...form, parentName: e.target.value })}
            placeholder={copy.parentPlaceholder}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="admission-phone">
            Phone / WhatsApp Number <span className="text-red-600">*</span>
          </Label>
          <Input
            id="admission-phone"
            required
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="9876543210"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="admission-program">
            {copy.programLabel} <span className="text-red-600">*</span>
          </Label>
          <Input
            id="admission-program"
            required
            value={form.classApplyingFor}
            onChange={(e) =>
              setForm({ ...form, classApplyingFor: e.target.value })
            }
            placeholder={copy.programPlaceholder}
          />
        </div>

        {/* Preschool-specific fields */}
        {schoolType === "preschool" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="admission-dob">
                Child&apos;s Date of Birth{" "}
                <span className="text-red-600">*</span>
              </Label>
              <Input
                id="admission-dob"
                required
                type="date"
                value={form.childDob}
                onChange={(e) => setForm({ ...form, childDob: e.target.value })}
              />
            </div>
            <div className="flex items-end pb-1">
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="admission-trial"
                  checked={form.trialClassRequested}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, trialClassRequested: checked === true })
                  }
                />
                <div className="space-y-0.5 leading-none">
                  <Label
                    htmlFor="admission-trial"
                    className="cursor-pointer font-medium"
                  >
                    Request a Trial Class / Campus Tour
                  </Label>
                  <p className="text-xs text-slate-500">
                    Our team will schedule a parent-child visit
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {/* K-12-specific field */}
        {schoolType === "k12" && (
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="admission-prev-school">
              Previous School (Optional)
            </Label>
            <Input
              id="admission-prev-school"
              value={form.previousSchool}
              onChange={(e) =>
                setForm({ ...form, previousSchool: e.target.value })
              }
              placeholder="Current or last attended school"
            />
          </div>
        )}

        {/* College-specific fields */}
        {schoolType === "college" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="admission-qualification">
                Last Qualification &amp; Percentage{" "}
                <span className="text-red-600">*</span>
              </Label>
              <Input
                id="admission-qualification"
                required
                value={form.lastQualification}
                onChange={(e) =>
                  setForm({ ...form, lastQualification: e.target.value })
                }
                placeholder="e.g. 10+2 PCM — 84% / BCA — 76%"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admission-score">
                Entrance Exam &amp; Score (Optional)
              </Label>
              <Input
                id="admission-score"
                value={form.entranceScore}
                onChange={(e) =>
                  setForm({ ...form, entranceScore: e.target.value })
                }
                placeholder="e.g. JEE Main 88%ile, CUET, CAT..."
              />
            </div>
          </>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="admission-notes">Additional Notes (Optional)</Label>
        <Textarea
          id="admission-notes"
          rows={3}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder={copy.notesPlaceholder}
        />
      </div>

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Submitting Enquiry..." : "Submit Admission Enquiry"}
      </Button>
    </form>
  );
}