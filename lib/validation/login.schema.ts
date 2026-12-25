import { z } from "zod";

// Client-side schemas are for user experience only.
// The server re-validates every request with its own rules (D-025).
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254, "Email is too long")
    .min(1, "Email is required")
    .email("Enter a valid email address")
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;
