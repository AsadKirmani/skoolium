"use client";

import { useState } from "react";
import { Button } from "@/components/ui/custom-button";
import { DateInput, Input, Select } from "@/components/ui/form-controls";
import { Modal } from "@/components/ui/overlays";
import type { CreateLeadInput } from "./types";

interface AddEnquiryModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitLead: (
    input: CreateLeadInput,
  ) => Promise<{ ok: boolean; error?: string }>;
}

const SOURCE_OPTIONS = [
  { label: "Walk-in", value: "walk_in" },
  { label: "Phone Call", value: "call" },
  { label: "WhatsApp", value: "whatsapp" },
  { label: "Website", value: "website" },
  { label: "Referral", value: "referral" },
];

const EMPTY_FORM = {
  studentName: "",
  parentName: "",
  phone: "",
  classApplyingFor: "",
  source: "walk_in",
  nextFollowUpAt: "",
};

export function AddEnquiryModal({
  open,
  onClose,
  onSubmitLead,
}: AddEnquiryModalProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function handleClose() {
    if (submitting) return;
    setFormError(null);
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setFormError(null);
    setSubmitting(true);

    const result = await onSubmitLead({
      ...form,
      nextFollowUpAt: form.nextFollowUpAt
        ? `${form.nextFollowUpAt}T09:00:00+05:30`
        : null,
    });

    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.error || "Failed to create enquiry");
      return;
    }

    setForm(EMPTY_FORM);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Add Walk-in or Call Enquiry"
      description="Create a new admission lead directly inside your school CRM."
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={submitting}
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            form="add-enquiry-form"
            loading={submitting}
          >
            Save Enquiry
          </Button>
        </>
      }
    >
      <form id="add-enquiry-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {formError}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            required
            label="Student Name"
            value={form.studentName}
            onChange={(e) => setForm({ ...form, studentName: e.target.value })}
            placeholder="Aarav Sharma"
          />
          <Input
            required
            label="Parent Name"
            value={form.parentName}
            onChange={(e) => setForm({ ...form, parentName: e.target.value })}
            placeholder="Rajesh Sharma"
          />
          <Input
            required
            label="Phone Number"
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
            placeholder="Nursery / Class VI"
          />
          <Select
            label="Enquiry Source"
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
            options={SOURCE_OPTIONS}
          />
          <DateInput
            label="Next Follow-up Date"
            value={form.nextFollowUpAt}
            onChange={(e) =>
              setForm({ ...form, nextFollowUpAt: e.target.value })
            }
          />
        </div>
      </form>
    </Modal>
  );
}