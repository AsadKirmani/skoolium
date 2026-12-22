"use client";

import * as React from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { cn } from "cn";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePicker } from "./date-picker";
import { FormField } from "./form-field";
import { MediaUpload } from "./media-upload";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";

interface BaseRhfFieldProps<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
> {
  control: Control<T, TContext, TTransformed>;
  name: FieldPath<T>;
  label: string;
  required?: boolean;
  hint?: string;
  fieldClassName?: string;
}

/* -------------------------------------------------------------------------- */
/* 1. FormInput (wraps shadcn Base-UI Input)                                  */
/* -------------------------------------------------------------------------- */

type FormInputProps<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
> = BaseRhfFieldProps<T, TContext, TTransformed> &
  Omit<
    React.ComponentProps<typeof Input>,
    "name" | "value" | "defaultValue" | "onChange" | "onBlur"
  >;

export function FormInput<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
>({
  control,
  name,
  label,
  required,
  hint,
  fieldClassName,
  id,
  ...inputProps
}: FormInputProps<T, TContext, TTransformed>) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          htmlFor={fieldId}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={fieldClassName}
        >
          <Input
            {...inputProps}
            id={fieldId}
            name={field.name}
            ref={field.ref}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            aria-invalid={fieldState.invalid}
            aria-describedby={
              fieldState.invalid ? `${fieldId}-error` : undefined
            }
          />
        </FormField>
      )}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 2. FormTextarea                                                            */
/* -------------------------------------------------------------------------- */

type FormTextareaProps<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
> = BaseRhfFieldProps<T, TContext, TTransformed> &
  Omit<
    React.ComponentProps<typeof Textarea>,
    "name" | "value" | "defaultValue" | "onChange" | "onBlur"
  >;

export function FormTextarea<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
>({
  control,
  name,
  label,
  required,
  hint,
  fieldClassName,
  id,
  ...textareaProps
}: FormTextareaProps<T, TContext, TTransformed>) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          htmlFor={fieldId}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={fieldClassName}
        >
          <Textarea
            {...textareaProps}
            id={fieldId}
            name={field.name}
            ref={field.ref}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            aria-invalid={fieldState.invalid}
            aria-describedby={
              fieldState.invalid ? `${fieldId}-error` : undefined
            }
          />
        </FormField>
      )}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 3. FormSelect                                                              */
/* -------------------------------------------------------------------------- */

interface SelectOption {
  value: string;
  label: string;
}

interface FormSelectProps<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
> extends BaseRhfFieldProps<T, TContext, TTransformed> {
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  triggerClassName?: string;
}

export function FormSelect<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
>({
  control,
  name,
  label,
  required,
  hint,
  fieldClassName,
  options,
  placeholder = "Select an option",
  disabled,
  id,
  triggerClassName,
}: FormSelectProps<T, TContext, TTransformed>) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const selectedLabel = options.find(
          (opt) => opt.value === field.value,
        )?.label;

        return (
          <FormField
            label={label}
            htmlFor={fieldId}
            required={required}
            hint={hint}
            error={fieldState.error?.message}
            className={fieldClassName}
          >
            <Select
              disabled={disabled}
              value={field.value ?? ""}
              onValueChange={(val) => {
                if (val !== null) field.onChange(val);
              }}
              onOpenChange={(open) => {
                if (!open) field.onBlur();
              }}
            >
              <SelectTrigger
                id={fieldId}
                ref={field.ref}
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? `${fieldId}-error` : undefined
                }
                className={cn(
                  "w-full",
                  fieldState.invalid &&
                    "border-destructive ring-3 ring-destructive/20",
                  triggerClassName,
                )}
              >
                <SelectValue>
                  {selectedLabel ?? (
                    <span className="text-muted-foreground">{placeholder}</span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {options.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        );
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 4. FormDatePicker                                                          */
/* -------------------------------------------------------------------------- */

type FormDatePickerProps<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
> = BaseRhfFieldProps<T, TContext, TTransformed> &
  Omit<
    React.ComponentProps<typeof DatePicker>,
    "value" | "onChange" | "onBlur" | "aria-invalid" | "aria-describedby"
  >;

export function FormDatePicker<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
>({
  control,
  name,
  label,
  required,
  hint,
  fieldClassName,
  id,
  className,
  ...pickerProps
}: FormDatePickerProps<T, TContext, TTransformed>) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          htmlFor={fieldId}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={fieldClassName}
        >
          <DatePicker
            {...pickerProps}
            id={fieldId}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            aria-invalid={fieldState.invalid}
            aria-describedby={
              fieldState.invalid ? `${fieldId}-error` : undefined
            }
            className={className}
          />
        </FormField>
      )}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 5. FormMediaUpload                                                         */
/* -------------------------------------------------------------------------- */

type FormMediaUploadProps<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
> = BaseRhfFieldProps<T, TContext, TTransformed> &
  Omit<
    React.ComponentProps<typeof MediaUpload>,
    | "value"
    | "onChange"
    | "onBlur"
    | "invalid"
    | "aria-invalid"
    | "aria-describedby"
  >;

export function FormMediaUpload<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
>({
  control,
  name,
  label,
  required,
  hint,
  fieldClassName,
  id,
  ...uploadProps
}: FormMediaUploadProps<T, TContext, TTransformed>) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          htmlFor={fieldId}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={fieldClassName}
        >
          <MediaUpload
            {...uploadProps}
            id={fieldId}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            invalid={fieldState.invalid}
            aria-invalid={fieldState.invalid}
            aria-describedby={
              fieldState.invalid ? `${fieldId}-error` : undefined
            }
          />
        </FormField>
      )}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 6. FormPasswordInput (Input + show/hide toggle)                            */
/* -------------------------------------------------------------------------- */

type FormPasswordInputProps<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
> = Omit<FormInputProps<T, TContext, TTransformed>, "type">;

export function FormPasswordInput<
  T extends FieldValues,
  TContext = unknown,
  TTransformed = T,
>({
  control,
  name,
  label,
  required,
  hint,
  fieldClassName,
  id,
  className,
  disabled,
  ...inputProps
}: FormPasswordInputProps<T, TContext, TTransformed>) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;
  const [showPassword, setShowPassword] = React.useState(false);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          label={label}
          htmlFor={fieldId}
          required={required}
          hint={hint}
          error={fieldState.error?.message}
          className={fieldClassName}
        >
          <div className="relative">
            <Input
              {...inputProps}
              id={fieldId}
              name={field.name}
              ref={field.ref}
              type={showPassword ? "text" : "password"}
              disabled={disabled}
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              aria-invalid={fieldState.invalid}
              aria-describedby={
                fieldState.invalid ? `${fieldId}-error` : undefined
              }
              className={cn("pr-9", className)}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={disabled}
              aria-pressed={showPassword}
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
      )}
    />
  );
}
