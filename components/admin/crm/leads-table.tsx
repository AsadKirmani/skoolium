"use client";

import { FiClock, FiMessageCircle, FiPhone } from "react-icons/fi";
import { DateInput, Select } from "@/components/ui/form-controls";
import { Menu } from "@/components/ui/overlays";
import {
  type Lead,
  PatchLeadInput
} from "./types";
import { formatDateInputIst } from "@/lib/date-utils";

interface LeadsTableProps {
  leads: Lead[];
  loading: boolean;
  canAssign: boolean;
  stageOptions: { label: string; value: string }[];
  staffOptions: { label: string; value: string }[];
  staffMap: Map<string, string>;
  onPatchLead: (leadId: string, payload: PatchLeadInput) => Promise<void>;
  onSelectLead: (leadId: string) => void;
}

function LeadMetadataBadges({
  metadata,
}: {
  metadata?: Record<string, string | boolean | undefined> | null;
}) {
  if (!metadata) return null;

  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {metadata.childDob && (
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
          DOB: {String(metadata.childDob)}
        </span>
      )}
      {metadata.trialClassRequested && (
        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">
          Trial Class
        </span>
      )}
      {metadata.previousSchool && (
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
          Prev: {String(metadata.previousSchool)}
        </span>
      )}
      {metadata.lastQualification && (
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
          Qual: {String(metadata.lastQualification)}
        </span>
      )}
      {metadata.entranceScore && (
        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] text-indigo-700">
          Score: {String(metadata.entranceScore)}
        </span>
      )}
    </div>
  );
}

export function LeadsTable({
  leads,
  loading,
  canAssign,
  stageOptions,
  staffOptions,
  staffMap,
  onPatchLead,
  onSelectLead,
}: LeadsTableProps) {
  return (
    <div
      style={{ borderRadius: "var(--radius, 0.375rem)" }}
      className="bg-white border border-slate-200 overflow-x-auto"
    >
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Student / Parent</th>
            <th className="px-4 py-3">Class</th>
            <th className="px-4 py-3">Pipeline Stage</th>
            <th className="px-4 py-3">Assigned To</th>
            <th className="px-4 py-3">Next Follow-up</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {loading ? (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                Loading enquiries...
              </td>
            </tr>
          ) : leads.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                No matching enquiries found.
              </td>
            </tr>
          ) : (
            leads.map((lead) => {
              const cleanPhone = lead.phone.replace(/\D/g, "").slice(-10);

              return (
                <tr key={lead.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">
                      {lead.studentName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {lead.parentName} • {lead.phone}
                    </p>
                  </td>

                  <td className="px-4 py-3 font-medium text-slate-800">
                    <p>{lead.classApplyingFor}</p>
                    <LeadMetadataBadges metadata={lead.metadata} />
                  </td>

                  <td className="px-4 py-3 w-44">
                    <Select
                      value={lead.stageId ?? ""}
                      onChange={(e) =>
                        onPatchLead(lead.id, { stageId: e.target.value })
                      }
                      options={stageOptions}
                      className="h-9 text-xs"
                    />
                  </td>

                  <td className="px-4 py-3 w-44">
                    {canAssign ? (
                      <Select
                        value={lead.assignedTo ?? ""}
                        onChange={(e) =>
                          onPatchLead(lead.id, {
                            assignedTo: e.target.value || null,
                          })
                        }
                        options={staffOptions}
                        className="h-9 text-xs"
                      />
                    ) : (
                      <span className="text-xs text-slate-600">
                        {(lead.assignedTo
                          ? staffMap.get(lead.assignedTo)
                          : null) ?? "Unassigned"}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3 w-40">
                    <DateInput
                      value={formatDateInputIst(lead.nextFollowUpAt)}
                      onChange={(e) =>
                        onPatchLead(lead.id, {
                          nextFollowUpAt: e.target.value
                            ? `${e.target.value}T09:00:00+05:30`
                            : null,
                        })
                      }
                      className="h-9 text-xs"
                    />
                  </td>

                  <td className="px-4 py-3 text-right">
                    <Menu
                      items={[
                        {
                          label: "View Follow-up Logs",
                          icon: <FiClock />,
                          onClick: () => onSelectLead(lead.id),
                        },
                        {
                          label: "Call Parent",
                          icon: <FiPhone />,
                          onClick: () => {
                            window.location.href = `tel:${lead.phone}`;
                          },
                        },
                        {
                          label: "WhatsApp Parent",
                          icon: <FiMessageCircle />,
                          onClick: () => {
                            window.open(
                              `https://wa.me/91${cleanPhone}`,
                              "_blank",
                              "noopener,noreferrer",
                            );
                          },
                        },
                      ]}
                    />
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