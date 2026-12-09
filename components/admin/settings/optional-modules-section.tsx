"use client";

import { Checkbox } from "@/components/ui/form-controls";
import {
  INSTITUTION_CAPABILITIES,
  isModuleAllowedForType,
} from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { OPTIONAL_MODULES_LIST } from "./settings-helpers";
import type { OptionalModuleKey } from "./types";

interface OptionalModulesSectionProps {
  schoolType: SchoolType;
  enabledModules: EnabledModules;
  onToggleModule: (key: OptionalModuleKey, checked: boolean) => void;
}

export function OptionalModulesSection({
  schoolType,
  enabledModules,
  onToggleModule,
}: OptionalModulesSectionProps) {
  const optionalModules = OPTIONAL_MODULES_LIST.filter((sec) =>
    isModuleAllowedForType(schoolType, sec.key),
  );

  return (
    <section
      style={{ borderRadius: "var(--radius, 0.375rem)" }}
      className="bg-white border border-slate-200 p-5 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Optional Modules
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Disabled modules are hidden from your public website and sidebar.
          </p>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">
          {INSTITUTION_CAPABILITIES[schoolType].label}
        </span>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {optionalModules.map((sec) => {
          const isEnabled = Boolean(enabledModules[sec.key]);
          return (
            <div
              key={sec.key}
              style={{ borderRadius: "var(--radius, 0.375rem)" }}
              className={`p-3 border transition space-y-2 ${
                isEnabled
                  ? "border-slate-300 bg-white"
                  : "border-slate-200 bg-slate-50/80"
              }`}
            >
              <div className="flex items-center justify-end">
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    isEnabled
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-200/70 text-slate-600"
                  }`}
                >
                  {isEnabled ? "Enabled" : "Disabled"}
                </span>
              </div>
              <Checkbox
                checked={isEnabled}
                onChange={(checked) => onToggleModule(sec.key, checked)}
                label={sec.title}
                description={sec.subtitle}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}