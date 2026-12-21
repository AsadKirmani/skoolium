"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiLoader } from "react-icons/fi";
import type {
  DomainSyncResult,
  InstitutionType,
  OnboardSchoolInput,
} from "./types";
import { normalizeDomainHost } from "@/lib/url-helpers";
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
  FormField,
  FormInput,
  FormPasswordInput,
  FormSelect,
} from "@/components/admin/shared";

interface OnboardSchoolFormProps {
  onSubmit: (input: OnboardSchoolInput) => Promise<{
    ok: boolean;
    error?: string;
    domainSync?: DomainSyncResult | null;
    provisioningWarning?: string | null;
  }>;
  open: boolean;
  onSuccess: (
    domainSync?: DomainSyncResult | null,
    provisioningStatus?: string | null,
    provisioningWarning?: string | null,
  ) => void;
  onOpenChange: (open: boolean) => void;
}

const INSTITUTION_TYPE_OPTIONS = [
  { value: "k12", label: "K–12 School" },
  { value: "preschool", label: "Preschool / Playschool" },
  { value: "college", label: "College / Higher Education" },
] as const;

const onboardSchoolSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "School name must be at least 2 characters")
    .max(120, "School name is too long"),
  slug: z
    .string()
    .trim()
    .min(2, "Subdomain slug must be at least 2 characters")
    .max(50, "Subdomain slug is too long")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers, and hyphens only",
    ),
  schoolType: z.enum(["k12", "preschool", "college"]),
  customDomain: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || Boolean(normalizeDomainHost(val)),
      "Enter a valid domain (e.g. stxaviers.in)",
    ),
  adminName: z
    .string()
    .trim()
    .min(2, "Admin name must be at least 2 characters")
    .max(100, "Admin name is too long"),
  adminEmail: z.string().trim().email("Enter a valid admin email address"),
  adminPassword: z
    .string()
    .min(10, "Initial password must be at least 10 characters")
    .max(128, "Password is too long"),
  tenantDatabaseUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^postgres(ql)?:\/\/.+/i.test(val),
      "Enter a valid PostgreSQL URL (postgresql://...)",
    ),
});

type OnboardFormValues = z.infer<typeof onboardSchoolSchema>;

const INITIAL_FORM: OnboardFormValues = {
  name: "",
  slug: "",
  customDomain: "",
  schoolType: "k12",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
  tenantDatabaseUrl: "",
};

export function OnboardSchoolForm(props: OnboardSchoolFormProps) {
  return props.open ? <OnboardSchoolFormContent {...props} /> : null;
}

function OnboardSchoolFormContent({
  onSubmit,
  onSuccess,
  onOpenChange,
  open,
}: OnboardSchoolFormProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<OnboardFormValues>({
    resolver: zodResolver(onboardSchoolSchema),
    mode: "onTouched",
    defaultValues: INITIAL_FORM,
  });

  async function handleFormSubmit(values: OnboardFormValues) {
    setFormError(null);

    const result = await onSubmit({
      ...values,
      schoolType: values.schoolType as InstitutionType,
      customDomain: values.customDomain
        ? (normalizeDomainHost(values.customDomain) ?? values.customDomain)
        : "",
    });

    if (!result.ok) {
      setFormError(result.error || "Failed to onboard school");
      return;
    }

    reset(INITIAL_FORM);
    onOpenChange(false);
    onSuccess(result.domainSync, result.provisioningWarning);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Onboard New Institution</DialogTitle>
          <DialogDescription>
            Creates the tenant workspace, default admission stages, and primary
            school admin account.
          </DialogDescription>
        </DialogHeader>

        <form
          id="onboard-school-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4 py-1"
        >
          {formError && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {formError}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="name"
              label="School Name"
              placeholder="e.g. St. Xavier's Academy"
              required
              disabled={isSubmitting}
            />

            <Controller
              control={control}
              name="slug"
              render={({ field, fieldState }) => (
                <FormField
                  label="Subdomain Slug"
                  htmlFor="onboard-school-slug"
                  required
                  error={fieldState.error?.message}
                >
                  <Input
                    id="onboard-school-slug"
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                      )
                    }
                    placeholder="e.g. stxaviers"
                    className="font-mono"
                    disabled={isSubmitting}
                    aria-invalid={fieldState.invalid}
                  />
                </FormField>
              )}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect
              control={control}
              name="schoolType"
              label="Institution Type"
              options={INSTITUTION_TYPE_OPTIONS}
              placeholder="Select institution type"
              required
              disabled={isSubmitting}
            />

            <FormInput
              control={control}
              name="customDomain"
              label="Custom Domain (Optional)"
              placeholder="e.g. stxavierslucknow.in"
              className="font-mono"
              disabled={isSubmitting}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="adminName"
              label="School Admin Name"
              placeholder="e.g. Rajesh Verma"
              required
              disabled={isSubmitting}
            />

            <FormInput
              control={control}
              name="adminEmail"
              label="School Admin Email"
              type="email"
              placeholder="admin@stxaviers.in"
              required
              disabled={isSubmitting}
            />
          </div>

          <FormPasswordInput
            control={control}
            name="adminPassword"
            label="Initial Password"
            hint="Minimum 10 characters"
            autoComplete="new-password"
            placeholder="Min 10 characters"
            required
            disabled={isSubmitting}
          />

          <FormPasswordInput
            control={control}
            name="tenantDatabaseUrl"
            label="Tenant Database URL (Optional)"
            autoComplete="off"
            placeholder="postgresql://user:pass@host:5432/school_db"
            className="font-mono text-xs"
            disabled={isSubmitting}
            hint="Leave blank to create in Pending state. Paste a Prisma-initialized Postgres URL to seed stages and activate immediately."
          />
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="onboard-school-form"
            disabled={isSubmitting}
          >
            {isSubmitting && <FiLoader className="size-3.5 animate-spin" />}
            {isSubmitting ? "Creating Tenant..." : "Create School & Admin"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
