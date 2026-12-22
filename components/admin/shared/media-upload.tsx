"use client";

import * as React from "react";
import {
  ExternalLink,
  FileText,
  ImageIcon,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import type { UploadPurpose } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import Image from "next/image";

interface MediaUploadProps {
  id?: string;
  purpose: UploadPurpose;
  value: string;
  onChange: (url: string) => void;
  onBlur?: () => void;
  kind?: "image" | "pdf";
  accept?: string;
  maxSizeMb?: number;
  presignEndpoint?: string;
  helperText?: string;
  disabled?: boolean;
  invalid?: boolean;
  "aria-describedby"?: string;
  className?: string;
}

interface PresignResponse {
  uploadUrl: string;
  objectKey?: string;
  publicUrl?: string | null;
  headers?: Record<string, string>;
  error?: string;
}

function uploadWithProgress(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);

    for (const [key, val] of Object.entries(headers)) {
      xhr.setRequestHeader(key, val);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(file);
  });
}

export function MediaUpload({
  id,
  purpose,
  value,
  onChange,
  onBlur,
  kind = "image",
  accept,
  maxSizeMb,
  presignEndpoint = "/api/admin/upload/presign",
  helperText,
  disabled = false,
  invalid = false,
  "aria-describedby": ariaDescribedBy,
  className,
}: MediaUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  const effectiveAccept =
    accept ??
    (kind === "pdf" ? "application/pdf" : "image/jpeg,image/png,image/webp");
  const effectiveMaxMb = maxSizeMb ?? (kind === "pdf" ? 10 : 5);

  async function handleFile(file: File | undefined) {
    if (!file || disabled || uploading) return;

    const maxBytes = effectiveMaxMb * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error(`File exceeds the ${effectiveMaxMb} MB size limit`);
      return;
    }

    setUploading(true);
    setProgress(5);

    try {
      const presignRes = await fetch(presignEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose,
          contentType:
            file.type || (kind === "pdf" ? "application/pdf" : "image/jpeg"),
          sizeBytes: file.size,
        }),
      });

      const presignData = (await presignRes
        .json()
        .catch(() => null)) as PresignResponse | null;

      const storedValue = presignData?.publicUrl || presignData?.objectKey;

      if (!presignRes.ok || !presignData?.uploadUrl || !storedValue) {
        throw new Error(presignData?.error || "Could not prepare upload");
      }

      setProgress(15);

      await uploadWithProgress(
        presignData.uploadUrl,
        file,
        presignData.headers ?? { "Content-Type": file.type },
        (pct) => setProgress(Math.max(15, pct)),
      );

      onChange(storedValue);
      onBlur?.();
      toast.success(kind === "pdf" ? "PDF uploaded" : "Image uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        id={id}
        type="file"
        tabIndex={-1}
        accept={effectiveAccept}
        disabled={disabled || uploading}
        aria-invalid={invalid}
        aria-describedby={ariaDescribedBy}
        className="sr-only"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {value ? (
        <div
          className={cn(
            "overflow-hidden rounded-lg border border-border bg-surface-muted/60",
            invalid && "border-destructive ring-3 ring-destructive/20",
          )}
        >
          {kind === "image" ? (
            <div className="relative h-40 w-full overflow-hidden bg-surface-muted">
              <Image
                src={value}
                alt="Uploaded preview"
                fill
                sizes="(max-width: 640px) 100vw, 480px"
                className={cn(
                  purpose === "logo" ? "object-contain p-3" : "object-cover",
                )}
              />
            </div>
          ) : (
            <div className="flex items-center gap-3 px-3.5 py-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
                <FileText className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">
                  {value.split("/").pop() || "Uploaded PDF"}
                </p>
                {value.startsWith("http://") ||
                value.startsWith("https://") ||
                value.startsWith("/") ? (
                  <a
                    href={value}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    Open file
                    <ExternalLink className="size-3" />
                  </a>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Stored securely in private bucket
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border bg-surface px-3 py-2">
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={disabled || uploading}
              onClick={() => inputRef.current?.click()}
            >
              Replace
            </Button>
            <Button
              type="button"
              variant="destructive-subtle"
              size="xs"
              disabled={disabled || uploading}
              onClick={() => {
                onChange("");
                onBlur?.();
              }}
            >
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || uploading}
          data-invalid={invalid || undefined}
          aria-describedby={ariaDescribedBy}
          onClick={() => inputRef.current?.click()}
          onBlur={onBlur}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled && !uploading) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-strong bg-surface-muted/40 px-4 py-6 text-center transition cursor-pointer",
            "hover:border-primary/60 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            dragging && "border-primary bg-accent/70",
            (disabled || uploading) && "pointer-events-none opacity-60",
            invalid && "border-destructive ring-3 ring-destructive/20",
          )}
        >
          <div className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
            {uploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : kind === "pdf" ? (
              <UploadCloud className="size-4" />
            ) : (
              <ImageIcon className="size-4" />
            )}
          </div>
          <p className="text-xs font-medium text-foreground">
            {uploading
              ? `Uploading… ${progress}%`
              : `Click to upload or drag & drop ${kind === "pdf" ? "PDF" : "image"}`}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {helperText ??
              (kind === "pdf"
                ? `PDF only · Max ${effectiveMaxMb} MB`
                : `PNG, JPG, or WebP · Max ${effectiveMaxMb} MB`)}
          </p>
        </button>
      )}

      {uploading && <Progress value={progress} className="h-1.5" />}
    </div>
  );
}
