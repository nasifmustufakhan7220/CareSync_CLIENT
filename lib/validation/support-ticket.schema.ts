import { z } from "zod";

// For quick feedback in the form only. The server checks the same rules again.
export const SUBJECT_MAX_LENGTH = 150;
export const MESSAGE_MAX_LENGTH = 2000;

export const supportTicketSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters")
    .max(SUBJECT_MAX_LENGTH, "Subject is too long"),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(MESSAGE_MAX_LENGTH, "Message is too long"),
});

export type SupportTicketInput = z.infer<typeof supportTicketSchema>;
