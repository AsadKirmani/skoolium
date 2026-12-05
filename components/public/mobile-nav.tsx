"use client";

import { useState } from "react";
import Link from "next/link";
import { FiMenu, FiX } from "react-icons/fi";

export interface PublicNavLink {
  href: string;
  label: string;
  isPrimary?: boolean;
}

export function PublicMobileNav({ links }: { links: PublicNavLink[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle menu"
        aria-expanded={open}
        style={{ borderRadius: "var(--radius)" }}
        className="p-2 border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
      >
        {open ? <FiX className="w-5 h-5" /> : <FiMenu className="w-5 h-5" />}
      </button>

      {open && (
        <div className="fixed inset-x-0 top-16 z-50 bg-white border-b border-slate-200 shadow-lg px-4 py-4 space-y-2">
          {links.map((item) =>
            item.isPrimary ? (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--primary-foreground)",
                  borderRadius: "var(--radius)",
                }}
                className="block text-center px-4 py-2.5 text-xs font-bold uppercase tracking-wider mt-2"
              >
                {item.label}
              </Link>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                style={{ borderRadius: "var(--radius)" }}
                className="block px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {item.label}
              </Link>
            )
          )}
        </div>
      )}
    </div>
  );
}