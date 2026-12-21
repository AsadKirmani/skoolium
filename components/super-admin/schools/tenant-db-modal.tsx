"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiLoader } from "react-icons/fi";
import type { ProvisioningStatus, SchoolRow } from "./types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormPasswordInput, FormSelect } from "@/components/admin/shared";

interface TenantDbModalProps {
  school: SchoolRow;
  onClose: () => void;
  onSaveDatabase: (
    schoolId: string,
    input: {
      tenantDatabaseUrl?: string;
      provisioningStatus?: ProvisioningStatus;
    },
  ) => Promise<{ ok: boolean; error?: string; school?: SchoolRow }>;
}

const STATUS_OPTIONS = [
  { value: "active", label: "Active (Live & Accessible)" },
  { value: "pending", label: "Pending (Setup Incomplete)" },
  { value: "suspended", label: "Suspended (Blocked)" },
] as const;

function buildTenantDbSchema(isPending: boolean) {
  return z.object({
    tenantDatabaseUrl: z
      .string()
      .trim()
      .refine(
        (val) => !isPending || val.length > 0,
        "Tenant Database URL is required to activate a pending school",
      )
      .refine(
        (val) => val === "" || /^postgres(ql)?:\/\/.+/i.test(val),
        "Enter a valid PostgreSQL connection URL (postgresql://...)",
      ),
    provisioningStatus: z.enum(["active", "pending", "suspended"]),
  });
}

type TenantDbFormValues = z.infer<ReturnType<typeof buildTenantDbSchema>>;

export function TenantDbModal({
  school,
  onClose,
  onSaveDatabase,
}: TenantDbModalProps) {
  const isPending = school.provisioningStatus === "pending";
  const schema = useMemo(() => buildTenantDbSchema(isPending), [isPending]);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<TenantDbFormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      tenantDatabaseUrl: "",
      provisioningStatus: isPending ? "active" : school.provisioningStatus,
    },
  });

  async function onSubmit(values: TenantDbFormValues) {
    setServerError(null);

    const res = await onSaveDatabase(school.id, {
      tenantDatabaseUrl: values.tenantDatabaseUrl || undefined,
      provisioningStatus: values.provisioningStatus,
    });

    if (!res.ok) {
      setServerError(res.error || "Failed to update tenant database");
      return;
    }

    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tenant Database — {school.name}</DialogTitle>
          <DialogDescription>
            Attach or rotate the isolated PostgreSQL database URL for{" "}
            <span className="font-mono">{school.tenantKey}</span>.
          </DialogDescription>
        </DialogHeader>

        <form
          id="tenant-db-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4 py-1"
        >
          {serverError && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {serverError}
            </p>
          )}

          <FormPasswordInput
            control={control}
            name="tenantDatabaseUrl"
            label={
              isPending
                ? "Tenant Database URL"
                : "Tenant Database URL (Optional)"
            }
            required={isPending}
            autoComplete="off"
            placeholder="postgresql://user:pass@host:5432/school_db"
            className="font-mono text-xs"
            disabled={isSubmitting}
            hint={
              isPending
                ? "Paste a Prisma-initialized Postgres URL. Default admission stages will be seeded automatically."
                : "Leave blank to keep the existing encrypted DB connection and only change status."
            }
          />

          <FormSelect
            control={control}
            name="provisioningStatus"
            label="Provisioning Status"
            options={STATUS_OPTIONS}
            required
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
          <Button type="submit" form="tenant-db-form" disabled={isSubmitting}>
            {isSubmitting && <FiLoader className="size-3.5 animate-spin" />}
            {isSubmitting ? "Saving..." : "Save Database Config"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
