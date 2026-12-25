import { z } from "zod";

// Client-side schemas are for user experience only.
// The server re-validates every request with its own rules (D-025).
export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
  email: z
    .string()
    .trim()
    .max(254, "Email is too long")
    .min(1, "Email is required")
    .email("Enter a valid email address")
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter")
    .regex(/[0-9]/, "Password must include at least one number"),
  role: z.enum(["PATIENT", "OPERATOR"]),
  image: z
    .union([z.literal(""), z.string().trim().url("Enter a valid image URL")])
    .optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
