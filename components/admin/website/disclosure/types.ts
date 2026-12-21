import type { MandatoryDisclosureInfo } from "@/types/school";

export interface DisclosureDoc {
  id: string;
  code: string;
  title: string;
  fileUrl: string;
  fileSizeLabel: string | null;
  displayOrder: number;
}

export type DisclosureSection = "general" | "staff" | "infrastructure";

export interface DisclosureDocFormValues {
  code: string;
  title: string;
  fileUrl: string;
  fileSizeLabel: string;
  displayOrder: string;
}

export const EMPTY_DOC_FORM: DisclosureDocFormValues = {
  code: "",
  title: "",
  fileUrl: "",
  fileSizeLabel: "",
  displayOrder: "0",
};

export type DisclosureInfoState = MandatoryDisclosureInfo;