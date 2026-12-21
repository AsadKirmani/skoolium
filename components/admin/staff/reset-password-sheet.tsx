"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FormField } from "@/components/admin/shared";
import type { StaffUserItem } from "./types";

interface ResetPasswordSheetProps {
  user: StaffUserItem | null;
  onOpenChange: (open: boolean) => void;
  saving: boolean;
  onSubmit: (userId: string, password: string) => Promise<boolean>;
}

export function ResetPasswordSheet({
  user,
  onOpenChange,
  saving,
  onSubmit,
}: ResetPasswordSheetProps) {
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setPassword("");
      setUnlocked(false);
      setShowPassword(false);
    }
  }, [user]);

  function unlockField() {
    if (!unlocked) setUnlocked(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const ok = await onSubmit(user.id, password);
    if (ok) onOpenChange(false);
  }

  return (
    <Sheet
      open={Boolean(user)}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>Reset Password</SheetTitle>
          <SheetDescription>
            Set a new password for {user?.name ?? "this staff member"} (
            {user?.email ?? ""}).
          </SheetDescription>
        </SheetHeader>

        <form
          id="reset-password-sheet-form"
          autoComplete="off"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <FormField
            label="New Password"
            htmlFor="staff-reset-passcode"
            hint="Minimum 10 characters"
            required
          >
            <div className="relative">
              <Input
                id="staff-reset-passcode"
                name="staff_reset_passcode"
                type={showPassword ? "text" : "password"}
                required
                minLength={10}
                autoComplete="new-password"
                data-lpignore="true"
                data-1p-ignore="true"
                data-form-type="other"
                readOnly={!unlocked}
                onPointerDown={unlockField}
                onFocus={unlockField}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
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
          <Button
            type="submit"
            form="reset-password-sheet-form"
            disabled={saving}
          >
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Password
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}