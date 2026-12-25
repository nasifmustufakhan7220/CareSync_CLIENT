import { z } from "zod";

// Client-side schemas are for user experience only.
// The server re-validates every request with its own schemas (D-025).
export const heroSearchSchema = z.object({
  department: z.string().trim().max(100),
  location: z.string().trim().max(100),
});

export type HeroSearchInput = z.infer<typeof heroSearchSchema>;
