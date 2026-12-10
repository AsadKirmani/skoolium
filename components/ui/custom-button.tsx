"use client";

import React from "react";
import { FiLoader } from "react-icons/fi";

export type ButtonVariant =
  | "primary"
  | "accent"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-xs sm:text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
  icon: "h-9 w-9 p-0 justify-center",
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--primary,#112b4f)] text-[var(--primary-foreground,#ffffff)] border-transparent focus:ring-2 focus:ring-[var(--primary,#112b4f)]/20 hover:brightness-95 active:brightness-90 focus-visible:ring-2 focus-visible:ring-[var(--primary,#112b4f)]/45",
  accent:
    "bg-[var(--accent,#92400e)] text-[var(--accent-foreground,#ffffff)] border-transparent focus:ring-2 focus:ring-[var(--accent,#92400e)]/20 hover:brightness-95 active:brightness-90 focus-visible:ring-2 focus-visible:ring-[var(--accent,#92400e)]/45",
  secondary:
    "bg-white text-slate-800 border-slate-300 focus:ring-1 focus:ring-slate-900/5 hover:bg-slate-50 hover:border-slate-400 active:bg-slate-100 focus-visible:border-[var(--primary,#112b4f)] focus-visible:ring-2 focus-visible:ring-[var(--primary,#112b4f)]/25",
  outline:
    "bg-white text-[var(--primary,#112b4f)] border-[var(--primary,#112b4f)] focus:ring-1 focus:ring-[var(--primary,#112b4f)]/10 hover:bg-[var(--primary,#112b4f)]/5 active:bg-[var(--primary,#112b4f)]/10 focus-visible:ring-2 focus-visible:ring-[var(--primary,#112b4f)]/30",
  ghost:
    "bg-transparent text-slate-600 border-transparent hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200/70 focus-visible:border-[var(--primary,#112b4f)] focus-visible:ring-2 focus-visible:ring-[var(--primary,#112b4f)]/20",
  danger:
    "bg-red-600 text-white border-transparent focus:ring-2 focus:ring-red-600/20 hover:bg-red-700 active:bg-red-800 focus-visible:ring-2 focus-visible:ring-red-600/40",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  children,
  className = "",
  style,
  type = "button",
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      style={{ borderRadius: "var(--radius, 0.375rem)", ...style }}
      className={`inline-flex items-center justify-center font-semibold border outline-none focus:outline-none select-none transition duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {loading ? (
        <FiLoader aria-hidden="true" className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : (
        leftIcon && (
          <span aria-hidden="true" className="shrink-0">
            {leftIcon}
          </span>
        )
      )}
      {children != null && <span>{children}</span>}
      {!loading && rightIcon && (
        <span aria-hidden="true" className="shrink-0">
          {rightIcon}
        </span>
      )}
    </button>
  );
}