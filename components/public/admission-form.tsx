"use client";

import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import { publicEnquirySchema } from "@/lib/validators";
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

function buildAdmissionFormSchema(schoolType: SchoolType) {
  return publicEnquirySchema.superRefine((data, ctx) => {
    if (schoolType === "preschool" && !data.details?.childDob) {
      ctx.addIssue({
        code: "custom",
        path: ["details", "childDob"],
        message: "Pick child's date of birth",
      });
    }

    if (
      schoolType === "college" &&
      (!data.details?.lastQualification ||
        data.details.lastQualification.trim().length < 2)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["details", "lastQualification"],
        message: "Enter last qualification and percentage",
      });
    }
  });
}

type AdmissionFormInput = z.input<typeof publicEnquirySchema>;
type AdmissionFormOutput = z.output<typeof publicEnquirySchema>;

const INITIAL_FORM: AdmissionFormInput = {
  studentName: "",
  parentName: "",
  phone: "",
  classApplyingFor: "",
  notes: "",
  website: "",
  details: {
    childDob: "",
    trialClassRequested: false,
    previousSchool: "",
    lastQualification: "",
    entranceScore: "",
  },
};

export default function AdmissionForm({
  schoolName,
  schoolType = "k12",
}: AdmissionFormProps) {
  const copy = FORM_COPY[schoolType];
  const schema = useMemo(
    () => buildAdmissionFormSchema(schoolType),
    [schoolType],
  );

  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<AdmissionFormInput, unknown, AdmissionFormOutput>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: INITIAL_FORM,
  });

  async function onSubmit(values: AdmissionFormOutput) {
    setServerError("");

    // Send only active schoolType metadata so backend strict parser passes cleanly
    const details =
      schoolType === "preschool"
        ? {
            childDob: values.details?.childDob || undefined,
            trialClassRequested: Boolean(values.details?.trialClassRequested),
          }
        : schoolType === "college"
          ? {
              lastQualification: values.details?.lastQualification || undefined,
              entranceScore: values.details?.entranceScore || undefined,
            }
          : {
              previousSchool: values.details?.previousSchool || undefined,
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
          notes: values.notes ?? "",
          website: values.website ?? "",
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
        <CheckCircle2
          style={{ color: "var(--primary, #112b4f)" }}
          className="mx-auto size-8"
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

        {schoolType === "preschool" && (
          <>
            <FormDatePicker
              control={control}
              name="details.childDob"
              label="Child's Date of Birth"
              placeholder="Pick date of birth"
              toYear={new Date().getFullYear()}
              required
              disabled={isSubmitting}
            />

            <div className="flex items-end pb-1">
              <Controller
                control={control}
                name="details.trialClassRequested"
                render={({ field }) => (
                  <div className="flex items-start gap-2.5">
                    <Checkbox
                      id="admission-trial"
                      checked={Boolean(field.value)}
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

        {schoolType === "k12" && (
          <FormInput
            control={control}
            name="details.previousSchool"
            label="Previous School (Optional)"
            placeholder="Current or last attended school"
            disabled={isSubmitting}
            fieldClassName="sm:col-span-2"
          />
        )}

        {schoolType === "college" && (
          <>
            <FormInput
              control={control}
              name="details.lastQualification"
              label="Last Qualification & Percentage"
              placeholder="e.g. 10+2 PCM — 84% / BCA — 76%"
              required
              disabled={isSubmitting}
            />

            <FormInput
              control={control}
              name="details.entranceScore"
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
