"use client";

import React, { useId } from "react";
import { FiChevronDown, FiCalendar, FiCheck } from "react-icons/fi";

const fieldBaseClass =
  "w-full bg-white text-slate-900 placeholder:text-slate-400 border border-slate-200 text-sm outline-none focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 disabled:bg-slate-100 disabled:text-slate-400 transition";

interface FieldWrapperProps {
  label?: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: React.ReactNode;
}

function FieldWrapper({ label, hint, error, htmlFor, children }: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-xs font-semibold text-slate-700"
        >
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export interface TextInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Input({
  label,
  hint,
  error,
  className = "",
  id,
  ...props
}: TextInputProps) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <FieldWrapper label={label} hint={hint} error={error} htmlFor={inputId}>
      <input
        id={inputId}
        style={{ borderRadius: "var(--radius)" }}
        className={`h-10 px-3.5 ${fieldBaseClass} ${
          error
            ? "border-red-500 focus:border-red-600 focus:ring-2 focus:ring-red-500/20"
            : ""
        } ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

export interface DateInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  hint?: string;
  error?: string;
}

export function DateInput({
  label,
  hint,
  error,
  className = "",
  id,
  ...props
}: DateInputProps) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <FieldWrapper label={label} hint={hint} error={error} htmlFor={inputId}>
      <div className="relative">
        <input
          id={inputId}
          type="date"
          style={{ borderRadius: "var(--radius)" }}
          className={`h-10 pl-3.5 pr-9 ${fieldBaseClass} ${className} appearance-none`}
          {...props}
        />
        <FiCalendar className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
      </div>
    </FieldWrapper>
  );
}

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export function Select({
  label,
  hint,
  error,
  options,
  placeholder,
  className = "",
  id,
  ...props
}: SelectProps) {
  const autoId = useId();
  const selectId = id || autoId;

  return (
    <FieldWrapper label={label} hint={hint} error={error} htmlFor={selectId}>
      <div className="relative">
        <select
          id={selectId}
          style={{ borderRadius: "var(--radius)" }}
          className={`h-10 pl-3.5 pr-9 appearance-none ${fieldBaseClass} ${className}`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <FiChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
      </div>
    </FieldWrapper>
  );
}

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Textarea({
  label,
  hint,
  error,
  className = "",
  id,
  rows = 3,
  ...props
}: TextareaProps) {
  const autoId = useId();
  const textareaId = id || autoId;

  return (
    <FieldWrapper label={label} hint={hint} error={error} htmlFor={textareaId}>
      <textarea
        id={textareaId}
        rows={rows}
        style={{ borderRadius: "var(--radius)" }}
        className={`p-3.5 resize-none ${fieldBaseClass} ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
}: CheckboxProps) {
  const autoId = useId();
  const boxId = id || autoId;

  return (
    <label
      htmlFor={boxId}
      className={`group flex items-start gap-3 select-none ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <input
        id={boxId}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <span
        style={{
          backgroundColor: checked ? "var(--primary, #112b4f)" : "#ffffff",
          borderColor: checked ? "var(--primary, #112b4f)" : "#cbd5e1",
          color: checked ? "var(--primary-foreground, #ffffff)" : "transparent",
          borderRadius: "calc(var(--radius, 0.375rem) * 0.65)",
        }}
        className="w-4.5 h-4.5 mt-0.5 border flex items-center justify-center shrink-0 transition peer-focus-visible:border-[var(--primary)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--primary)]/25"
      >
        <FiCheck className="w-3 h-3 stroke-[3]" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-900">{label}</span>
        {description && (
          <span className="block text-xs text-slate-500 mt-0.5">{description}</span>
        )}
      </span>
    </label>
  );
}

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
}: ToggleProps) {
  const autoId = useId();
  const switchId = id || autoId;

  return (
    <div className="flex items-center justify-between gap-4">
      <label
        htmlFor={switchId}
        className={`min-w-0 ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className="block text-sm font-medium text-slate-900">{label}</span>
        {description && (
          <span className="block text-xs text-slate-500 mt-0.5">{description}</span>
        )}
      </label>

      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        style={{
          backgroundColor: checked ? "var(--primary, #112b4f)" : "#cbd5e1",
        }}
        className="relative inline-flex h-6 w-11 shrink-0 rounded-full border border-transparent p-0.5 outline-none focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/25 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span
          className={`h-5 w-5 rounded-full bg-white shadow-2xs transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export interface RadioOption {
  label: string;
  value: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: RadioOption[];
  label?: string;
  className?: string;
}

export function RadioGroup({
  name,
  value,
  onChange,
  options,
  label,
  className = "",
}: RadioGroupProps) {
  return (
    <div role="radiogroup" aria-label={label} className="space-y-2">
      {label && (
        <p className="text-xs font-semibold text-slate-700">{label}</p>
      )}
      <div className={`space-y-2 ${className}`}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <label
              key={opt.value}
              style={{
                borderRadius: "var(--radius)",
                borderColor: active ? "var(--primary, #112b4f)" : undefined,
              }}
              className={`flex items-start gap-3 p-3 border transition select-none has-[:focus-visible]:border-[var(--primary)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--primary)]/25 ${
                opt.disabled
                  ? "opacity-50 cursor-not-allowed border-slate-200"
                  : active
                    ? "ring-2 ring-[var(--primary)]/15 bg-slate-50/80 cursor-pointer"
                    : "border-slate-200 hover:bg-slate-50/50 cursor-pointer"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={active}
                disabled={opt.disabled}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              <span
                style={{
                  borderColor: active ? "var(--primary, #112b4f)" : "#cbd5e1",
                }}
                className="w-4 h-4 mt-0.5 rounded-full border-2 flex items-center justify-center shrink-0 bg-white"
              >
                {active && (
                  <span
                    style={{ backgroundColor: "var(--primary, #112b4f)" }}
                    className="w-2 h-2 rounded-full"
                  />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-slate-900">
                  {opt.label}
                </span>
                {opt.description && (
                  <span className="block text-xs text-slate-500 mt-0.5">
                    {opt.description}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}