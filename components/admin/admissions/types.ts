export interface Stage {
  id: string;
  name: string;
  position: number;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
}

export interface Lead {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  classApplyingFor: string;
  source: string;
  stageId: string | null;
  assignedTo: string | null;
  nextFollowUpAt: string | null;
  metadata?: Record<string, string | boolean | undefined> | null;
  createdAt: string;
}

export interface CrmUser {
  id: string;
  role: string;
}

export type QuickFilter = "all" | "mine" | "due_today" | "overdue";

export interface CreateLeadInput {
  studentName: string;
  parentName: string;
  phone: string;
  classApplyingFor: string;
  source: string;
  nextFollowUpAt: string | null;
}

export interface PatchLeadInput {
  stageId?: string;
  assignedTo?: string | null;
  nextFollowUpAt?: string | null;
  remark?: string;
}

export interface AdmissionStageItem {
  id: string;
  name: string;
  slug?: string;
  sortOrder: number;
  color?: string | null;
  isDefault?: boolean;
  isTerminal?: boolean;
  isAdmitted?: boolean;
  enquiryCount?: number;
}

export interface EnquiryItem {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  classApplyingFor: string;
  source: string;
  stageId?: string | null;
  stageName?: string | null;
  stage?: { id: string; name: string } | null;
  assignedToName?: string | null;
  nextFollowUpAt?: string | null;
  createdAt: string;
}

export type FollowUpBucket = "overdue" | "today" | "upcoming" | "all";

export const ENQUIRY_SOURCES: { value: string; label: string }[] = [
  { value: "all", label: "All Sources" },
  { value: "website", label: "School Website" },
  { value: "walk_in", label: "Walk-in" },
  { value: "phone", label: "Phone Call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "referral", label: "Referral" },
];

export const FOLLOW_UP_ACTIONS: { value: string; label: string }[] = [
  { value: "call", label: "Phone Call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "visit", label: "Campus Visit" },
  { value: "note", label: "General Note" },
];

export function getIstYmd(date: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(typeof date === "string" ? new Date(date) : date);
}

export function formatIstDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function getStageLabel(enquiry: EnquiryItem): string {
  return enquiry.stage?.name ?? enquiry.stageName ?? "New Enquiry";
}