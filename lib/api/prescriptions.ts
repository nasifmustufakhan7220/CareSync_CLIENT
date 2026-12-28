import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

// Same limits as the server (the server is the real check).
export const MEDICINE_FIELD_MAX_LENGTH = 100;
export const INSTRUCTIONS_MAX_LENGTH = 300;
export const NOTES_MAX_LENGTH = 5000;
export const MAX_MEDICINES = 20;

const medicationSchema = z.object({
  name: z.string(),
  dosage: z.string(),
  frequency: z.string(),
  duration: z.string(),
  instructions: z.string(),
});

const prescriptionSchema = z.object({
  appointmentId: z.string(),
  doctorName: z.string(),
  registrationNumber: z.string(),
  medications: z.array(medicationSchema),
  consultationNotes: z.string(),
  issuedAt: z.string(),
  updatedAt: z.string(),
});
const responseSchema = z.object({ prescription: prescriptionSchema });

export type Medication = z.infer<typeof medicationSchema>;
export type Prescription = z.infer<typeof prescriptionSchema>;
export type PrescriptionInput = { medications: Medication[]; consultationNotes: string };

export class PrescriptionApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// The operator and the patient read the same prescription through their own URL.
// The server finds the user from the JWT and returns 404 to anyone else.
function prescriptionUrl(role: "OPERATOR" | "PATIENT", appointmentId: string): string {
  const base = role === "OPERATOR" ? "operator/queue" : "patient/appointments";
  return `${API_BASE_URL}/api/v1/${base}/${encodeURIComponent(appointmentId)}/prescription`;
}

async function send(
  url: string,
  sessionUserId: string,
  input?: PrescriptionInput,
): Promise<Prescription> {
  const token = await getBearerToken(sessionUserId);
  const response = await fetch(url, {
    method: input ? "PUT" : "GET",
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(input ? { "Content-Type": "application/json" } : {}),
    },
    body: input ? JSON.stringify(input) : undefined,
  });

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    const messages: Record<number, string> = {
      401: "Your session has expired. Please sign in again.",
      403: "You are not allowed to open this prescription.",
      404: input ? "Appointment not found." : "No prescription has been written yet.",
      409: "A prescription can be written only for a confirmed or completed appointment.",
      422: "Please check the prescription fields.",
    };
    throw new PrescriptionApiError(
      response.status,
      messages[response.status] ?? "Something went wrong. Please try again.",
    );
  }
  return responseSchema.parse(await response.json()).prescription;
}

export function getPrescription(
  role: "OPERATOR" | "PATIENT",
  appointmentId: string,
  sessionUserId: string,
): Promise<Prescription> {
  return send(prescriptionUrl(role, appointmentId), sessionUserId);
}

// Operator only: writes or updates the prescription of an own appointment.
export function savePrescription(
  appointmentId: string,
  input: PrescriptionInput,
  sessionUserId: string,
): Promise<Prescription> {
  return send(prescriptionUrl("OPERATOR", appointmentId), sessionUserId, input);
}
