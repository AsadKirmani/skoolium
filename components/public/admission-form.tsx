"use client";

import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiCheckCircle } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  FormDatePicker,
  FormInput,
  FormTextarea,
} from "@/components/admin/shared";
import type { SchoolType } from "@/types/school";

interface AdmissionFormProps {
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

function buildAdmissionSchema(schoolType: SchoolType) {
  return z.object({
    studentName: z
      .string()
      .trim()
      .min(2, "Enter full name (at least 2 characters)")
      .max(100, "Name is too long"),
    parentName: z
      .string()
      .trim()
      .min(2, "Enter parent or guardian name")
      .max(100, "Name is too long"),
    phone: z
      .string()
      .trim()
      .refine((val) => {
        const digits = val.replace(/\D/g, "");
        return digits.length >= 10 && digits.length <= 13;
      }, "Enter a valid 10-digit phone number"),
    classApplyingFor: z
      .string()
      .trim()
      .min(1, "Enter the class or course applying for")
      .max(80, "Value is too long"),
    notes: z.string().trim().max(1000, "Notes are too long"),
    website: z.string(),
    childDob:
      schoolType === "preschool"
        ? z
            .string()
            .trim()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick child's date of birth")
        : z.string(),
    trialClassRequested: z.boolean(),
    previousSchool: z.string().trim().max(120, "School name is too long"),
    lastQualification:
      schoolType === "college"
        ? z
            .string()
            .trim()
            .min(2, "Enter last qualification and percentage")
            .max(120, "Qualification is too long")
        : z.string().trim().max(120),
    entranceScore: z.string().trim().max(100, "Entrance score is too long"),
  });
}

type AdmissionFormValues = z.infer<ReturnType<typeof buildAdmissionSchema>>;

const INITIAL_FORM: AdmissionFormValues = {
  studentName: "",
  parentName: "",
  phone: "",
  classApplyingFor: "",
  notes: "",
  website: "",
  childDob: "",
  trialClassRequested: false,
  previousSchool: "",
  lastQualification: "",
  entranceScore: "",
};

export default function AdmissionForm({
  schoolName,
  schoolType = "k12",
}: AdmissionFormProps) {
  const copy = FORM_COPY[schoolType];
  const schema = useMemo(() => buildAdmissionSchema(schoolType), [schoolType]);

  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<AdmissionFormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: INITIAL_FORM,
  });

  async function onSubmit(values: AdmissionFormValues) {
    setServerError("");

    const details =
      schoolType === "preschool"
        ? {
            childDob: values.childDob || undefined,
            trialClassRequested: values.trialClassRequested,
          }
        : schoolType === "college"
          ? {
              lastQualification: values.lastQualification || undefined,
              entranceScore: values.entranceScore || undefined,
            }
          : {
              previousSchool: values.previousSchool || undefined,
            };

    try {
      const res = await fetch("/api/public/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: values.studentName,
          parentName: values.parentName,
          phone: values.phone,
          classApplyingFor: values.classApplyingFor,
          notes: values.notes,
          website: values.website,
          details,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setServerError(
          data?.error || "Could not submit your enquiry. Please try again.",
        );
        return;
      }

      setSubmitted(true);
    } catch {
      setServerError(
        "Network error while submitting enquiry. Please try again.",
      );
    }
  }

  if (submitted) {
    return (
      <div
        style={{ borderRadius: "var(--radius, 0.375rem)" }}
        className="space-y-3 border border-emerald-200 bg-emerald-50/70 p-6 text-center"
      >
        <FiCheckCircle
          style={{ color: "var(--primary, #112b4f)" }}
          className="mx-auto h-8 w-8"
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
        <p className="mx-auto max-w-md text-xs text-slate-600 sm:text-sm">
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
            reset(INITIAL_FORM);
          }}
          className="mt-2"
        >
          Submit Another Enquiry
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError && (
        <div
          role="alert"
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {serverError}
        </div>
      )}

      {/* Honeypot field */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
        {...register("website")}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          control={control}
          name="studentName"
          label={copy.studentLabel}
          placeholder={copy.studentPlaceholder}
          required
          disabled={isSubmitting}
        />

        <FormInput
          control={control}
          name="parentName"
          label={copy.parentLabel}
          placeholder={copy.parentPlaceholder}
          required
          disabled={isSubmitting}
        />

        <FormInput
          control={control}
          name="phone"
          label="Phone / WhatsApp Number"
          type="tel"
          placeholder="9876543210"
          required
          disabled={isSubmitting}
        />

        <FormInput
          control={control}
          name="classApplyingFor"
          label={copy.programLabel}
          placeholder={copy.programPlaceholder}
          required
          disabled={isSubmitting}
        />

        {/* Preschool-specific fields */}
        {schoolType === "preschool" && (
          <>
            <FormDatePicker
              control={control}
              name="childDob"
              label="Child's Date of Birth"
              placeholder="Pick date of birth"
              toYear={new Date().getFullYear()}
              required
              disabled={isSubmitting}
            />

            <div className="flex items-end pb-1">
              <Controller
                control={control}
                name="trialClassRequested"
                render={({ field }) => (
                  <div className="flex items-start gap-2.5">
                    <Checkbox
                      id="admission-trial"
                      checked={field.value}
                      disabled={isSubmitting}
                      onCheckedChange={(checked) =>
                        field.onChange(checked === true)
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
                )}
              />
            </div>
          </>
        )}

        {/* K-12-specific field */}
        {schoolType === "k12" && (
          <FormInput
            control={control}
            name="previousSchool"
            label="Previous School (Optional)"
            placeholder="Current or last attended school"
            disabled={isSubmitting}
            fieldClassName="sm:col-span-2"
          />
        )}

        {/* College-specific fields */}
        {schoolType === "college" && (
          <>
            <FormInput
              control={control}
              name="lastQualification"
              label="Last Qualification & Percentage"
              placeholder="e.g. 10+2 PCM — 84% / BCA — 76%"
              required
              disabled={isSubmitting}
            />

            <FormInput
              control={control}
              name="entranceScore"
              label="Entrance Exam & Score (Optional)"
              placeholder="e.g. JEE Main 88%ile, CUET, CAT..."
              disabled={isSubmitting}
            />
          </>
        )}
      </div>

      <FormTextarea
        control={control}
        name="notes"
        label="Additional Notes (Optional)"
        rows={3}
        placeholder={copy.notesPlaceholder}
        disabled={isSubmitting}
      />

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Submitting Enquiry..." : "Submit Admission Enquiry"}
      </Button>
    </form>
  );
}
