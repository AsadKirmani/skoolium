export interface TcRecord {
  id: string;
  tcNumber: string;
  admissionNo: string;
  studentName: string;
  fatherName: string;
  classLastStudied: string;
  issueDate: string;
  fileUrl: string | null;
  isVerified: boolean;
}

export interface TcFormValues {
  tcNumber: string;
  admissionNo: string;
  studentName: string;
  fatherName: string;
  classLastStudied: string;
  issueDate: string;
  fileUrl: string;
  isVerified: boolean;
}

export type TcStatusFilter = "all" | "verified" | "unverified";

export function getTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function createEmptyTcForm(): TcFormValues {
  return {
    tcNumber: "",
    admissionNo: "",
    studentName: "",
    fatherName: "",
    classLastStudied: "",
    issueDate: getTodayYmd(),
    fileUrl: "",
    isVerified: true,
  };
}