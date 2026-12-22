"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2 } from "lucide-react";
import { createAdminEnquirySchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FormDatePicker,
  FormInput,
  FormSelect,
} from "@/components/admin/shared";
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

type AddEnquiryInput = z.input<typeof createAdminEnquirySchema>;
type AddEnquiryOutput = z.output<typeof createAdminEnquirySchema>;

const EMPTY_FORM: AddEnquiryInput = {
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
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<AddEnquiryInput, unknown, AddEnquiryOutput>({
    resolver: zodResolver(createAdminEnquirySchema),
    mode: "onTouched",
    defaultValues: EMPTY_FORM,
  });

  useEffect(() => {
    if (open) {
      reset(EMPTY_FORM);
    }
  }, [open, reset]);

  async function onSubmit(values: AddEnquiryOutput) {
    const result = await onSubmitLead({
      studentName: values.studentName,
      parentName: values.parentName,
      phone: values.phone,
      classApplyingFor: values.classApplyingFor,
      source: values.source,
      nextFollowUpAt: values.nextFollowUpAt
        ? `${values.nextFollowUpAt}T09:00:00+05:30`
        : null,
    });

    if (result.ok) {
      reset(EMPTY_FORM);
      onClose();
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting && !nextOpen) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Walk-in or Call Enquiry</DialogTitle>
          <DialogDescription>
            Record a new student enquiry at the school admission desk.
          </DialogDescription>
        </DialogHeader>

        <form
          id="add-enquiry-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="grid gap-4 py-1 sm:grid-cols-2"
        >
          <FormInput
            control={control}
            name="studentName"
            label="Student Name"
            placeholder="Aarav Sharma"
            required
            disabled={isSubmitting}
          />

          <FormInput
            control={control}
            name="parentName"
            label="Parent Name"
            placeholder="Rajesh Sharma"
            required
            disabled={isSubmitting}
          />

          <FormInput
            control={control}
            name="phone"
            label="Phone Number"
            type="tel"
            placeholder="9876543210"
            required
            disabled={isSubmitting}
          />

          <FormInput
            control={control}
            name="classApplyingFor"
            label="Class Applying For"
            placeholder="Nursery / Class VI"
            required
            disabled={isSubmitting}
          />

          <FormSelect
            control={control}
            name="source"
            label="Enquiry Source"
            options={SOURCE_OPTIONS}
            placeholder="Select source"
            required
            disabled={isSubmitting}
            triggerClassName="h-9"
          />

          <FormDatePicker
            control={control}
            name="nextFollowUpAt"
            label="Next Follow-up Date"
            placeholder="Optional date"
            allowClear
            disabled={isSubmitting}
          />
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" form="add-enquiry-form" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
            Save Enquiry
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
