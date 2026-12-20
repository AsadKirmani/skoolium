import type { VercelDomainStatus } from "@/lib/vercel-domains";

export type InstitutionType = "preschool" | "k12" | "college";

export type ProvisioningStatus = "pending" | "active" | "suspended";

export interface SchoolRow {
  id: string;
  name: string;
  slug: string;
  tenantKey: string;
  schoolType: InstitutionType;
  customDomain: string | null;
  provisioningStatus: ProvisioningStatus;
  isActive: boolean;
  createdAt: string;
}

export interface OnboardSchoolInput {
  name: string;
  slug: string;
  customDomain: string;
  tenantDatabaseUrl: string;
  schoolType: InstitutionType;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

export type DomainSyncResult =
  | { synced: true; status: VercelDomainStatus }
  | { synced: false; error: string };