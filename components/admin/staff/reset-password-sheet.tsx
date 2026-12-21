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
import { FormPasswordInput } from "@/components/admin/shared";
import type { StaffUserItem } from "./types";

const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128, "Password is too long"),
});

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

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
  const [unlockedUserId, setUnlockedUserId] = useState<string | null>(null);
  const unlocked = unlockedUserId === user?.id;

  const { control, handleSubmit, reset } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onTouched",
    defaultValues: { password: "" },
  });

  useEffect(() => {
    if (user) reset({ password: "" });
  }, [user, reset]);

  function unlockField() {
    if (user && !unlocked) setUnlockedUserId(user.id);
  }

  function closeSheet() {
    setUnlockedUserId(null);
    onOpenChange(false);
  }

  async function handleFormSubmit(values: ResetPasswordValues) {
    if (!user) return;
    const ok = await onSubmit(user.id, values.password);
    if (ok) closeSheet();
  }

  return (
    <Sheet
      open={Boolean(user)}
      onOpenChange={(next) => {
        if (!saving) {
          if (next) onOpenChange(true);
          else closeSheet();
        }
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
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <FormPasswordInput
            control={control}
            name="password"
            label="New Password"
            hint="Minimum 10 characters"
            autoComplete="new-password"
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            readOnly={!unlocked}
            onPointerDown={unlockField}
            onFocus={unlockField}
            placeholder="Enter new password"
            required
            disabled={saving}
          />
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
