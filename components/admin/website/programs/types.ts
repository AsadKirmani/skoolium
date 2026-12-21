import type { SchoolType } from "@/types/school";

export interface ProgramItem {
  id: string;
  category: string;
  title: string;
  eligibility: string | null;
  durationOrAge: string | null;
  feeSummary: string | null;
  intake: string | null;
  description: string | null;
  syllabusUrl: string | null;
  displayOrder: number;
  isPublished: boolean;
}

export interface ProgramFormValues {
  category: string;
  title: string;
  eligibility: string;
  durationOrAge: string;
  feeSummary: string;
  intake: string;
  description: string;
  syllabusUrl: string;
  displayOrder: string;
  isPublished: boolean;
}

export interface ProgramTypeCopy {
  eyebrow: string;
  pageTitle: string;
  pageDescription: string;
  defaultCategory: string;
  categoryLabel: string;
  categoryPlaceholder: string;
  titleLabel: string;
  titlePlaceholder: string;
  eligibilityLabel: string;
  eligibilityPlaceholder: string;
  durationLabel: string;
  durationPlaceholder: string;
  ctaLabel: string;
  emptyTitle: string;
  emptyDescription: string;
}

export const PROGRAM_TYPE_COPY: Record<SchoolType, ProgramTypeCopy> = {
  preschool: {
    eyebrow: "Academics",
    pageTitle: "Preschool Programmes",
    pageDescription:
      "Manage Playgroup, Nursery, LKG, and UKG programmes, age criteria, and fee summaries.",
    defaultCategory: "Early Years",
    categoryLabel: "Programme Group",
    categoryPlaceholder: "e.g. Early Years, Foundation",
    titleLabel: "Programme Name",
    titlePlaceholder: "e.g. Playgroup, Nursery, LKG, UKG",
    eligibilityLabel: "Age Eligibility",
    eligibilityPlaceholder: "e.g. 2.5 to 3.5 Years",
    durationLabel: "Timings / Duration",
    durationPlaceholder: "e.g. 9:00 AM – 12:00 PM",
    ctaLabel: "Add Programme",
    emptyTitle: "No programmes added yet",
    emptyDescription:
      "Add your Playgroup, Nursery, or KG programmes so parents can see age criteria and timings.",
  },
  k12: {
    eyebrow: "Academics",
    pageTitle: "Classes, Eligibility & Fee Structure",
    pageDescription:
      "Manage class-wise admission criteria, subjects, and fee summaries shown on your public website.",
    defaultCategory: "Primary",
    categoryLabel: "School Wing",
    categoryPlaceholder: "e.g. Primary, Middle, Senior Secondary",
    titleLabel: "Class / Stream",
    titlePlaceholder: "e.g. Class XI — Science",
    eligibilityLabel: "Eligibility Criteria",
    eligibilityPlaceholder: "e.g. Min 75% in Class X Board",
    durationLabel: "Age / Duration",
    durationPlaceholder: "Optional age band or session duration",
    ctaLabel: "Add Class / Stream",
    emptyTitle: "No classes or fee structures added yet",
    emptyDescription:
      "Publish class-wise admission criteria, streams, and fee highlights for prospective parents.",
  },
  college: {
    eyebrow: "Academics",
    pageTitle: "Courses & Programmes",
    pageDescription:
      "Manage UG, PG, Diploma, and Certificate courses with duration, eligibility, intake, and syllabus.",
    defaultCategory: "UG",
    categoryLabel: "Programme Level",
    categoryPlaceholder: "e.g. UG, PG, Diploma, Certificate",
    titleLabel: "Course Title",
    titlePlaceholder: "e.g. B.Sc. Computer Science",
    eligibilityLabel: "Eligibility Criteria",
    eligibilityPlaceholder: "e.g. 10+2 with Maths, min 50%",
    durationLabel: "Course Duration",
    durationPlaceholder: "e.g. 3 Years / 6 Semesters",
    ctaLabel: "Add Course",
    emptyTitle: "No courses added yet",
    emptyDescription:
      "List your degree and diploma courses with intake capacity, fees, and syllabus links.",
  },
};

export function createEmptyProgramForm(
  schoolType: SchoolType,
): ProgramFormValues {
  return {
    category: PROGRAM_TYPE_COPY[schoolType].defaultCategory,
    title: "",
    eligibility: "",
    durationOrAge: "",
    feeSummary: "",
    intake: "",
    description: "",
    syllabusUrl: "",
    displayOrder: "0",
    isPublished: true,
  };
}