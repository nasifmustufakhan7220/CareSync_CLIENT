import { z } from "zod";

// Client-side UX validation only. The server re-validates every field with its
// own schema (createConsultationSlotSchema) and enforces all security rules (D-025).
const dateSchema = z
  .string()
  .min(1, "Date is required")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    );
  }, "Date must be a real calendar date");

const timeSchema = z
  .string()
  .min(1, "Time is required")
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must use HH:mm format");

export const createOperatorSlotSchema = z
  .strictObject({
    date: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,
    consultationFee: z.coerce
      .number({ error: "Consultation fee must be a number" })
      .int("Consultation fee must be a whole number of BDT")
      .min(1, "Consultation fee must be at least 1 BDT")
      .max(100000, "Consultation fee must be at most 100000 BDT"),
    consultationMode: z.enum(["IN_PERSON", "ONLINE"], {
      error: "Choose In-Person or Online",
    }),
  })
  .refine((slot) => slot.endTime > slot.startTime, {
    path: ["endTime"],
    message: "End time must be after start time",
  });

export type CreateOperatorSlotInput = z.infer<typeof createOperatorSlotSchema>;
