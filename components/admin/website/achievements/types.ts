export interface AchievementItem {
  id: string;
  groupLabel: string;
  session: string;
  studentName: string;
  scoreOrTitle: string;
  rankBadge: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isPublished: boolean;
}

export interface AchievementFormValues {
  groupLabel: string;
  session: string;
  studentName: string;
  scoreOrTitle: string;
  rankBadge: string;
  imageUrl: string;
  displayOrder: string;
}

export function createEmptyAchievementForm(
  lastGroup = "",
  lastSession = "2025-26",
): AchievementFormValues {
  return {
    groupLabel: lastGroup,
    session: lastSession,
    studentName: "",
    scoreOrTitle: "",
    rankBadge: "",
    imageUrl: "",
    displayOrder: "0",
  };
}
