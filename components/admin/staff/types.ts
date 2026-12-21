export type StaffRole = "school_admin" | "cms_manager" | "crm_manager";

export interface StaffUserItem {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
}

export interface CreateStaffValues {
  name: string;
  email: string;
  password: string;
  role: StaffRole;
}

export type UserStatusFilter = "all" | "active" | "inactive";

export const ROLE_OPTIONS: { value: StaffRole; label: string }[] = [
  { value: "school_admin", label: "School Admin" },
  { value: "cms_manager", label: "Website Coordinator" },
  { value: "crm_manager", label: "Admissions Officer" },
];

export function createEmptyUserForm(): CreateStaffValues {
  return {
    name: "",
    email: "",
    password: "",
    role: "cms_manager",
  };
}