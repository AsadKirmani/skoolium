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