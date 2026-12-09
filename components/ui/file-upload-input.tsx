"use client";

import React, { useId, useRef, useState } from "react";
import {
  FiCheckCircle,
  FiExternalLink,
  FiFileText,
  FiImage,
  FiLoader,
  FiLock,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import { uploadToR2 } from "@/lib/upload-client";
import type { UploadPurpose } from "@/lib/storage";

interface ClientPurposeConfig {
  kind: "image" | "document";
  isPrivate: boolean;
  accept: string;
  allowedTypes: readonly string[];
  maxBytes: number;
  hint: string;
}

const IMAGE_CONFIG: ClientPurposeConfig = {
  kind: "image",
  isPrivate: false,
  accept: "image/jpeg,image/png,image/webp",
  allowedTypes: ["image/jpeg", "image/png", "image/webp"],
  maxBytes: 5 * 1024 * 1024,
  hint: "JPG, PNG, or WebP — max 5 MB",
};

const PUBLIC_PDF_CONFIG: ClientPurposeConfig = {
  kind: "document",
  isPrivate: false,
  accept: "application/pdf",
  allowedTypes: ["application/pdf"],
  maxBytes: 10 * 1024 * 1024,
  hint: "PDF document — max 10 MB",
};

const PRIVATE_PDF_CONFIG: ClientPurposeConfig = {
  ...PUBLIC_PDF_CONFIG,
  isPrivate: true,
  hint: "Private PDF (stored securely, never publicly exposed) — max 10 MB",
};

const PURPOSE_CONFIG: Record<UploadPurpose, ClientPurposeConfig> = {
  logo: IMAGE_CONFIG,
  about: IMAGE_CONFIG,
  gallery: IMAGE_CONFIG,
  faculty: IMAGE_CONFIG,
  achievement: IMAGE_CONFIG,
  notice: PUBLIC_PDF_CONFIG,
  program: PUBLIC_PDF_CONFIG,
  campus: PUBLIC_PDF_CONFIG,
  disclosure: PUBLIC_PDF_CONFIG,
  tc: PRIVATE_PDF_CONFIG,
};

export interface FileUploadInputProps {
  label: string;
  purpose: UploadPurpose;
  value: string;
  onChange: (nextValue: string) => void;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  onPreviewPrivate?: () => void;
}

function isSafePreviewUrl(value: string): boolean {
  if (!value) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function getFileDisplayName(value: string): string {
  const clean = value.split("?")[0];
  const segment = clean.split("/").pop();
  return segment || "Uploaded file";
}

export function FileUploadInput({
  label,
  purpose,
  value,
  onChange,
  description,
  required = false,
  disabled = false,
  onPreviewPrivate,
}: FileUploadInputProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");

  const config = PURPOSE_CONFIG[purpose];
  const isBusy = uploading || disabled;

  async function processFile(file: File | undefined | null) {
    if (!file || isBusy) return;
    setError("");

    if (file.size <= 0) {
      setError("Selected file is empty.");
      return;
    }

    if (!config.allowedTypes.includes(file.type)) {
      setError(
        config.kind === "image"
          ? "Only JPG, PNG, and WebP images are allowed."
          : "Only PDF documents are allowed.",
      );
      return;
    }

    if (file.size > config.maxBytes) {
      const maxMb = Math.round(config.maxBytes / (1024 * 1024));
      setError(`File exceeds the ${maxMb} MB limit.`);
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadToR2(file, purpose);
      const nextVal = config.isPrivate
        ? uploaded.objectKey
        : (uploaded.publicUrl ?? "");

      if (!nextVal) {
        throw new Error("Upload completed without a file reference.");
      }

      onChange(nextVal);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    void processFile(e.target.files?.[0]);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    if (isBusy) return;
    void processFile(e.dataTransfer.files?.[0]);
  }

  function handleClear() {
    if (isBusy) return;
    setError("");
    onChange("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  const hasValue = value.trim().length > 0;
  const canRenderPublicPreview = !config.isPrivate && isSafePreviewUrl(value);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-slate-700"
        >
          {label}
          {required && <span className="text-red-600 ml-0.5">*</span>}
        </label>
        {config.isPrivate && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
            <FiLock className="w-3 h-3" /> Private Storage
          </span>
        )}
      </div>

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept={config.accept}
        disabled={isBusy}
        onChange={handleFileChange}
        className="sr-only"
      />

      {/* Dropzone */}
      <div
        role="button"
        tabIndex={isBusy ? -1 : 0}
        aria-disabled={isBusy}
        onClick={() => !isBusy && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (!isBusy && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isBusy) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        style={{ borderRadius: "var(--radius, 0.375rem)" }}
        className={`border border-dashed px-4 py-4 text-center transition outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary,#112b4f)]/30 ${
          isBusy
            ? "border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed"
            : dragActive
              ? "border-[var(--primary,#112b4f)] bg-slate-50 cursor-pointer"
              : "border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/60 cursor-pointer"
        }`}
      >
        <div className="flex flex-col items-center gap-1.5">
          {uploading ? (
            <FiLoader className="w-5 h-5 text-slate-600 animate-spin" />
          ) : (
            <FiUploadCloud className="w-5 h-5 text-slate-500" />
          )}
          <p className="text-xs font-semibold text-slate-700">
            {uploading
              ? "Uploading file..."
              : hasValue
                ? "Click or drop a file to replace"
                : "Click to choose a file or drag and drop"}
          </p>
          <p className="text-[11px] text-slate-500">{config.hint}</p>
        </div>
      </div>

      {/* Uploaded Value Preview */}
      {hasValue && (
        <div
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="flex items-center justify-between gap-3 px-3 py-2 border border-slate-200 bg-slate-50"
        >
          <div className="flex items-center gap-3 min-w-0">
            {config.kind === "image" && canRenderPublicPreview ? (
              <img
                src={value}
                alt="Uploaded preview"
                className="w-10 h-10 rounded object-cover border border-slate-200 shrink-0 bg-white"
              />
            ) : (
              <div className="w-9 h-9 rounded bg-white border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                {config.kind === "image" ? (
                  <FiImage className="w-4 h-4" />
                ) : (
                  <FiFileText className="w-4 h-4" />
                )}
              </div>
            )}

            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 truncate flex items-center gap-1.5">
                <FiCheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{getFileDisplayName(value)}</span>
              </p>
              <p className="text-[11px] text-slate-500">
                {config.isPrivate
                  ? "Encrypted private key attached"
                  : "Uploaded and ready to save"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canRenderPublicPreview && (
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100"
              >
                View <FiExternalLink className="w-3 h-3" />
              </a>
            )}

            {config.isPrivate && onPreviewPrivate && (
              <button
                type="button"
                onClick={onPreviewPrivate}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
              >
                View <FiExternalLink className="w-3 h-3" />
              </button>
            )}

            <button
              type="button"
              disabled={isBusy}
              onClick={handleClear}
              aria-label="Remove uploaded file"
              className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 disabled:opacity-50 cursor-pointer"
            >
              <FiX className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {description && !error && (
        <p className="text-[11px] text-slate-500">{description}</p>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-600 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}