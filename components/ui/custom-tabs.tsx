"use client";

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  badge?: string | number;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  className = "",
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      style={{ borderRadius: "var(--radius, 0.375rem)" }}
      className={`inline-flex flex-wrap items-center gap-1 border border-slate-200 bg-white p-1 ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            style={{
              borderRadius: "calc(var(--radius, 0.375rem) * 0.75)",
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold border transition outline-none focus:outline-none disabled:opacity-40 disabled:pointer-events-none cursor-pointer ${
              active
                ? "bg-slate-900 text-white border-slate-700"
                : "bg-transparent text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-50 focus-visible:border-slate-400 focus-visible:ring-2 focus-visible:ring-slate-900/15"
            }`}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}