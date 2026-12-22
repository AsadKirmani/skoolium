"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DatePickerProps {
  value: string;
  onChange: (ymd: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
  fromYear?: number;
  toYear?: number;
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  className?: string;
}

function parseYmdToLocalDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined;
  }
  return date;
}

function formatLocalDateToYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function DatePicker({
  value,
  onChange,
  onBlur,
  placeholder = "Pick a date",
  disabled = false,
  allowClear = false,
  fromYear = 2000,
  toYear = new Date().getFullYear() + 5,
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = React.useMemo(() => parseYmdToLocalDate(value), [value]);

  return (
    <div className={cn("relative flex min-w-0 items-center", className)}>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) onBlur?.();
        }}
      >
        <PopoverTrigger
          disabled={disabled}
          render={
            <Button
              id={id}
              type="button"
              variant="outline"
              disabled={disabled}
              aria-invalid={ariaInvalid}
              aria-describedby={ariaDescribedBy}
              className={cn(
                "h-9 w-full justify-start font-normal text-left",
                !selected && "text-muted-foreground",
                allowClear && selected && "pr-8",
                ariaInvalid && "border-destructive ring-3 ring-destructive/20",
              )}
            />
          }
        >
          <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">
            {selected ? format(selected, "dd MMM yyyy") : placeholder}
          </span>
        </PopoverTrigger>

        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            captionLayout="dropdown"
            startMonth={new Date(fromYear, 0)}
            endMonth={new Date(toYear, 11)}
            onSelect={(day) => {
              if (day) {
                onChange(formatLocalDateToYmd(day));
                onBlur?.();
                setOpen(false);
              }
            }}
          />
        </PopoverContent>
      </Popover>

      {allowClear && selected && !disabled && (
        <button
          type="button"
          aria-label="Clear date"
          onClick={() => {
            onChange("");
            onBlur?.();
          }}
          className="absolute right-2 inline-flex size-5 items-center justify-center rounded text-muted-foreground transition hover:bg-accent hover:text-foreground cursor-pointer"
        >
          <X className="size-3" />
        </button>
      )}
    </div>
  );
}