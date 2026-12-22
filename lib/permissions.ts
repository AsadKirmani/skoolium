import type { UserRole } from "@/lib/auth";

export type Permission =
  | "platform.schools.provision"
  | "platform.schools.change_type"
  | "platform.schools.manage_modules"
  | "school.profile.edit"
  | "school.users.manage"
  | "cms.content.view"
  | "cms.content.write"
  | "cms.content.publish"
  | "cms.content.delete"
  | "crm.enquiries.view_all"
  | "crm.enquiries.create"
  | "crm.enquiries.update"
  | "crm.enquiries.assign"
  | "crm.enquiries.export"
  | "crm.stages.manage";

export const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  super_admin: new Set<Permission>([
    "platform.schools.provision",
    "platform.schools.change_type",
    "platform.schools.manage_modules",
    "school.profile.edit",
    "school.users.manage",
    "cms.content.view",
    "cms.content.write",
    "cms.content.publish",
    "cms.content.delete",
    "crm.enquiries.view_all",
    "crm.enquiries.create",
    "crm.enquiries.update",
    "crm.enquiries.assign",
    "crm.enquiries.export",
    "crm.stages.manage",
  ]),
  school_admin: new Set<Permission>([
    "school.profile.edit",
    "school.users.manage",
    "cms.content.view",
    "cms.content.write",
    "cms.content.publish",
    "cms.content.delete",
    "crm.enquiries.view_all",
    "crm.enquiries.create",
    "crm.enquiries.update",
    "crm.enquiries.assign",
    "crm.enquiries.export",
    "crm.stages.manage",
  ]),
  cms_manager: new Set<Permission>([
    "cms.content.view",
    "cms.content.write",
    "cms.content.publish",
    "cms.content.delete",
  ]),
  crm_manager: new Set<Permission>([
    "crm.enquiries.view_all",
    "crm.enquiries.create",
    "crm.enquiries.update",
    "crm.enquiries.assign",
    "crm.enquiries.export",
    "crm.stages.manage",
  ]),
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}
