"use client";

import { FiExternalLink, FiPower } from "react-icons/fi";
import type { SchoolRow } from "./types";
import { buildLiveSiteUrl } from "@/lib/url-helpers";

interface SchoolsTableProps {
  schools: SchoolRow[];
  loading: boolean;
  togglingId: string | null;
  onToggleActive: (school: SchoolRow) => Promise<void>;
}

export function SchoolsTable({
  schools,
  loading,
  togglingId,
  onToggleActive,
}: SchoolsTableProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">School</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Live URL</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {loading ? (
            <tr>
              <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                Loading schools...
              </td>
            </tr>
          ) : schools.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                No institutions onboarded yet. Click &ldquo;Onboard New
                School&rdquo; to create your first tenant.
              </td>
            </tr>
          ) : (
            schools.map((school) => {
              const live = buildLiveSiteUrl({slug: school.slug, customDomain: school.customDomain});
              const isToggling = togglingId === school.id;

              return (
                <tr key={school.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {school.name}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {school.schoolType}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={live?.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-600 hover:underline"
                    >
                      {live?.label}
                      <FiExternalLink />
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        school.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {school.isActive ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={isToggling}
                      onClick={() => onToggleActive(school)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      <FiPower />
                      {isToggling
                        ? "Updating..."
                        : school.isActive
                          ? "Suspend"
                          : "Activate"}
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}