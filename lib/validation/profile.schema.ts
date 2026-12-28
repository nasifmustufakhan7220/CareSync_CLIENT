import { z } from "zod";

// For quick feedback in the form only; the server checks everything again.
export const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(/^(?:\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladeshi mobile number, for example 01712345678"),
  bio: z.string().trim().max(500, "Bio must be at most 500 characters"),
});
