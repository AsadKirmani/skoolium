import { z } from "zod";

export const publicEnquirySchema = z.object({
  schoolId: z.string().uuid("Invalid school reference"),
  studentName: z.string().trim().min(2, "Student name is required").max(100),
  parentName: z.string().trim().min(2, "Parent/Guardian name is required").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid 10-digit phone number"),
  classApplyingFor: z.string().trim().min(1, "Please select or enter a class").max(40),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  // Honeypot field (real users ko nahi dikhega, bots ise fill karenge)
  website: z.string().optional(),
});