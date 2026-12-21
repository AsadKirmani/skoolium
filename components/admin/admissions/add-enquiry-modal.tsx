"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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

const addEnquirySchema = z.object({
  studentName: z
    .string()
    .trim()
    .min(2, "Enter student name (at least 2 characters)")
    .max(100, "Student name is too long"),
  parentName: z
    .string()
    .trim()
    .min(2, "Enter parent or guardian name")
    .max(100, "Parent name is too long"),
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
    .min(1, "Enter class or programme applying for")
    .max(60, "Class name is too long"),
  source: z.enum(["walk_in", "call", "whatsapp", "website", "referral"]),
  nextFollowUpAt: z
    .string()
    .refine(
      (val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val),
      "Pick a valid date",
    ),
});

type AddEnquiryValues = z.infer<typeof addEnquirySchema>;

const EMPTY_FORM: AddEnquiryValues = {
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
  } = useForm<AddEnquiryValues>({
    resolver: zodResolver(addEnquirySchema),
    mode: "onTouched",
    defaultValues: EMPTY_FORM,
  });

  useEffect(() => {
    if (open) {
      reset(EMPTY_FORM);
    }
  }, [open, reset]);

  async function onSubmit(values: AddEnquiryValues) {
    const result = await onSubmitLead({
      ...values,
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
          <Button
            type="submit"
            form="add-enquiry-form"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
            Save Enquiry
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}