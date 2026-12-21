"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  FormInput,
  FormPasswordInput,
  FormSelect,
} from "@/components/admin/shared";
import {
  createEmptyUserForm,
  ROLE_OPTIONS,
  type CreateStaffValues,
  type StaffRole,
} from "./types";

const createStaffSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128, "Password is too long"),
  role: z.enum(["school_admin", "cms_manager", "crm_manager"], {
    message: "Select a staff role",
  }),
});

type CreateStaffSchemaValues = z.infer<typeof createStaffSchema>;

interface UserFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving: boolean;
  onSubmit: (values: CreateStaffValues) => Promise<boolean>;
}

export function UserFormSheet({
  open,
  onOpenChange,
  saving,
  onSubmit,
}: UserFormSheetProps) {
  const [fieldsUnlocked, setFieldsUnlocked] = useState(false);

  const { control, handleSubmit, reset } = useForm<CreateStaffSchemaValues>({
    resolver: zodResolver(createStaffSchema),
    mode: "onTouched",
    defaultValues: createEmptyUserForm() as CreateStaffSchemaValues,
  });

  useEffect(() => {
    if (open) {
      reset(createEmptyUserForm() as CreateStaffSchemaValues);
    }
  }, [open, reset]);

  function changeOpen(next: boolean) {
    setFieldsUnlocked(false);
    onOpenChange(next);
  }

  function unlockFields() {
    if (!fieldsUnlocked) setFieldsUnlocked(true);
  }

  async function handleFormSubmit(values: CreateStaffSchemaValues) {
    const ok = await onSubmit({
      ...values,
      role: values.role as StaffRole,
    });
    if (ok) changeOpen(false);
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!saving) changeOpen(next);
      }}
    >
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-lg">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>Add Staff Member</SheetTitle>
          <SheetDescription>
            Create a login account for a School Admin, Website Coordinator, or
            Admissions Officer.
          </SheetDescription>
        </SheetHeader>

        <form
          id="user-sheet-form"
          autoComplete="off"
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <FormInput
            control={control}
            name="name"
            label="Full Name"
            autoComplete="off"
            placeholder="e.g. Priya Sharma"
            required
            disabled={saving}
          />

          <FormInput
            control={control}
            name="email"
            label="Email Address"
            type="email"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            readOnly={!fieldsUnlocked}
            onPointerDown={unlockFields}
            onFocus={unlockFields}
            placeholder="staff@school.edu.in"
            required
            disabled={saving}
          />

          <FormPasswordInput
            control={control}
            name="password"
            label="Temporary Password"
            hint="Minimum 10 characters"
            autoComplete="new-password"
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            readOnly={!fieldsUnlocked}
            onPointerDown={unlockFields}
            onFocus={unlockFields}
            placeholder="Enter temporary password"
            required
            disabled={saving}
          />

          <FormSelect
            control={control}
            name="role"
            label="Role"
            options={ROLE_OPTIONS}
            placeholder="Select role"
            required
            disabled={saving}
          />
        </form>

        <SheetFooter className="border-t border-border bg-surface-muted/50 px-4 py-3">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => changeOpen(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="user-sheet-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Create Staff User
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
