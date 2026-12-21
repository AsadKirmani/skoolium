"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FormField } from "@/components/admin/shared";
import {
  createEmptyUserForm,
  ROLE_OPTIONS,
  type CreateStaffValues,
  type StaffRole,
} from "./types";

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
  const [form, setForm] = useState<CreateStaffValues>(createEmptyUserForm);
  const [fieldsUnlocked, setFieldsUnlocked] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(createEmptyUserForm());
      setFieldsUnlocked(false);
      setShowPassword(false);
    }
  }, [open]);

  function unlockFields() {
    if (!fieldsUnlocked) setFieldsUnlocked(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSubmit(form);
    if (ok) onOpenChange(false);
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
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
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <FormField label="Full Name" htmlFor="staff-full-name" required>
            <Input
              id="staff-full-name"
              name="staff_member_full_name"
              autoComplete="off"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Priya Sharma"
            />
          </FormField>

          <FormField
            label="Email Address"
            htmlFor="staff-contact-addr"
            required
          >
            <Input
              id="staff-contact-addr"
              name="staff_new_email"
              type="email"
              required
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-form-type="other"
              readOnly={!fieldsUnlocked}
              onPointerDown={unlockFields}
              onFocus={unlockFields}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="staff@school.edu.in"
            />
          </FormField>

          <FormField
            label="Temporary Password"
            htmlFor="staff-temp-passcode"
            hint="Minimum 10 characters"
            required
          >
            <div className="relative">
              <Input
                id="staff-temp-passcode"
                name="staff_new_passcode"
                type={showPassword ? "text" : "password"}
                required
                minLength={10}
                autoComplete="new-password"
                data-lpignore="true"
                data-1p-ignore="true"
                data-form-type="other"
                readOnly={!fieldsUnlocked}
                onPointerDown={unlockFields}
                onFocus={unlockFields}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter temporary password"
                className="pr-9"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showPassword ? (
                  <EyeOff className="size-3.5" />
                ) : (
                  <Eye className="size-3.5" />
                )}
              </Button>
            </div>
          </FormField>

          <FormField label="Role" htmlFor="staff-role" required>
            <Select
              value={form.role}
              onValueChange={(value) => {
                if (value) setForm({ ...form, role: value as StaffRole });
              }}
              items={ROLE_OPTIONS}
            >
              <SelectTrigger id="staff-role" className="w-full">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </form>

        <SheetFooter className="border-t border-border bg-surface-muted/50 px-4 py-3">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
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
