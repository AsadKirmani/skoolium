export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  eventDate: string | null;
  imageUrl: string;
  isPublished: boolean;
}

export interface GalleryFormValues {
  title: string;
  category: string;
  eventDate: string;
  imageUrl: string;
}

export const GALLERY_CATEGORIES = [
  "Events",
  "Campus",
  "Sports",
  "Activities",
] as const;

export function createEmptyGalleryForm(): GalleryFormValues {
  return {
    title: "",
    category: "Events",
    eventDate: "",
    imageUrl: "",
  };
}