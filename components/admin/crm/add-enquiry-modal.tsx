"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePicker, FormField } from "@/components/admin/shared";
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
] as const;

const SOURCE_LABEL_MAP: Record<string, string> = Object.fromEntries(
  SOURCE_OPTIONS.map((opt) => [opt.value, opt.label]),
);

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

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    const result = await onSubmitLead({
      ...form,
      studentName: form.studentName.trim(),
      parentName: form.parentName.trim(),
      phone: form.phone.trim(),
      classApplyingFor: form.classApplyingFor.trim(),
      nextFollowUpAt: form.nextFollowUpAt
        ? `${form.nextFollowUpAt}T09:00:00+05:30`
        : null,
    });
    setSubmitting(false);

    if (result.ok) {
      setForm(EMPTY_FORM);
      onClose();
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!submitting && !nextOpen) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Walk-in or Call Enquiry</DialogTitle>
          <DialogDescription>
            Create a new admission lead directly inside your school CRM.
          </DialogDescription>
        </DialogHeader>

        <form
          id="add-enquiry-form"
          onSubmit={handleSubmit}
          className="grid gap-4 py-1 sm:grid-cols-2"
        >
          <FormField label="Student Name" htmlFor="crm-student" required>
            <Input
              id="crm-student"
              required
              value={form.studentName}
              onChange={(e) =>
                setForm({ ...form, studentName: e.target.value })
              }
              placeholder="Aarav Sharma"
            />
          </FormField>

          <FormField label="Parent Name" htmlFor="crm-parent" required>
            <Input
              id="crm-parent"
              required
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              placeholder="Rajesh Sharma"
            />
          </FormField>

          <FormField label="Phone Number" htmlFor="crm-phone" required>
            <Input
              id="crm-phone"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="9876543210"
            />
          </FormField>

          <FormField label="Class Applying For" htmlFor="crm-class" required>
            <Input
              id="crm-class"
              required
              value={form.classApplyingFor}
              onChange={(e) =>
                setForm({ ...form, classApplyingFor: e.target.value })
              }
              placeholder="Nursery / Class VI"
            />
          </FormField>

          <FormField label="Enquiry Source" required>
            <Select
              value={form.source}
              onValueChange={(val) => {
                if (val) setForm({ ...form, source: val });
              }}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue>
                  {SOURCE_LABEL_MAP[form.source] ?? "Select source"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {SOURCE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Next Follow-up Date" htmlFor="crm-followup">
            <DatePicker
              id="crm-followup"
              allowClear
              placeholder="Optional date"
              value={form.nextFollowUpAt}
              onChange={(nextFollowUpAt) =>
                setForm({ ...form, nextFollowUpAt })
              }
            />
          </FormField>
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" form="add-enquiry-form" disabled={submitting}>
            {submitting && <Loader2 className="size-3.5 animate-spin" />}
            Save Enquiry
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}