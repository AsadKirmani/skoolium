export interface NoticeItem {
  id: string;
  title: string;
  category: string;
  noticeDate: string;
  attachmentUrl: string | null;
  isPublished: boolean;
}

export interface NoticeFormValues {
  title: string;
  category: string;
  noticeDate: string;
  attachmentUrl: string;
  isPublished: boolean;
}

export const NOTICE_CATEGORIES = [
  "General",
  "Admissions",
  "Exam",
  "Holiday",
  "Event",
] as const;

export function getTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function createEmptyNoticeForm(): NoticeFormValues {
  return {
    title: "",
    category: "General",
    noticeDate: getTodayYmd(),
    attachmentUrl: "",
    isPublished: true,
  };
}