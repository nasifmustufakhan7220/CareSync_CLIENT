import { z } from "zod"

import { allDoctorItemSchema } from "@/lib/validation/all-doctors.schema"

// Client-side expected API shapes for the doctor profile and booking flow.
// The backend endpoints for these are not implemented yet; these schemas keep
// the UI strictly tied to real backend data once the APIs are ready.

export const doctorProfileSchema = allDoctorItemSchema

export const consultationModeSchema = z.enum(["IN_PERSON", "ONLINE"])

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must use HH:mm format")

export const availableSlotSchema = z
  .object({
    id: z.string().min(1),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format"),
    startTime: timeSchema,
    endTime: timeSchema,
    mode: consultationModeSchema,
    consultationFeeBdt: z.number().int().nonnegative(),
    isAvailable: z.boolean(),
  })
  .strict()
  .refine((slot) => slot.endTime > slot.startTime, {
    path: ["endTime"],
    message: "End time must be after start time",
  })

export const availableSlotsResponseSchema = z
  .object({
    items: z.array(availableSlotSchema),
  })
  .strict()

export const createBookingRequestSchema = z
  .object({
    slotId: z.string().min(1),
    consultationMode: consultationModeSchema,
    contactPhone: z.string().min(1),
    symptoms: z.string().min(1),
    medicalHistory: z.string().optional(),
  })
  .strict()

export const createBookingResponseSchema = z
  .object({
    appointmentId: z.string().min(1),
    message: z.string().min(1),
  })
  .strict()

export type DoctorProfile = z.infer<typeof doctorProfileSchema>
export type ConsultationMode = z.infer<typeof consultationModeSchema>
export type AvailableSlot = z.infer<typeof availableSlotSchema>
export type AvailableSlotsResponse = z.infer<typeof availableSlotsResponseSchema>
export type CreateBookingRequest = z.infer<typeof createBookingRequestSchema>
export type CreateBookingResponse = z.infer<typeof createBookingResponseSchema>
