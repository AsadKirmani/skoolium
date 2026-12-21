export interface FacultyItem {
  id: string;
  name: string;
  designation: string;
  department: string | null;
  qualification: string | null;
  experience: string | null;
  photoUrl: string | null;
  bio: string | null;
  displayOrder: number;
  isPublished: boolean;
}

export interface FacultyFormValues {
  name: string;
  designation: string;
  department: string;
  qualification: string;
  experience: string;
  photoUrl: string;
  bio: string;
  displayOrder: string;
  isPublished: boolean;
}

export function createEmptyFacultyForm(): FacultyFormValues {
  return {
    name: "",
    designation: "",
    department: "",
    qualification: "",
    experience: "",
    photoUrl: "",
    bio: "",
    displayOrder: "0",
    isPublished: true,
  };
}