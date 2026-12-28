import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

// Shape of one appointment returned by GET /api/v1/patient/appointments.
// appointmentStatus is shown exactly as the server stores it (for example "Pending").
// canCancel is decided by the server; the page only reads it.
const appointmentSchema = z.object({
  appointmentId: z.string(),
  doctorName: z.string(),
  appointmentDate: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  consultationMode: z.string(),
  appointmentStatus: z.string(),
  canCancel: z.boolean(),
  // True while the appointment can still be paid online, until paymentDueAt.
  canPay: z.boolean(),
  paymentDueAt: z.string().nullable(),
  // True for a completed appointment without a rating; ratedStars is the given rating.
  canReview: z.boolean(),
  ratedStars: z.number().nullable(),
  // True when the doctor has written a prescription or notes.
  hasPrescription: z.boolean(),
});

const appointmentsResponseSchema = z.object({
  appointments: z.array(appointmentSchema),
});

const cancelResponseSchema = z.object({
  appointmentId: z.string(),
  appointmentStatus: z.string(),
});

export type PatientAppointment = z.infer<typeof appointmentSchema>;

export class PatientAppointmentApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "PatientAppointmentApiError";
    this.status = status;
  }
}

// Picks a friendly message for each error status.
function getErrorMessage(status: number, fallback: string): string {
  switch (status) {
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "Only patients can view this page.";
    case 404:
      return "Appointment not found.";
    case 409:
      return "This appointment can no longer be cancelled.";
    default:
      return fallback;
  }
}

// Returns the signed-in patient's own appointments.
// No IDs are sent: the server finds the patient from the JWT.
export async function getPatientAppointments(sessionUserId: string): Promise<PatientAppointment[]> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(`${API_BASE_URL}/api/v1/patient/appointments`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    // A 401 means the token is expired or invalid; drop it so the next try fetches a new one.
    if (response.status === 401) clearBearerToken();
    throw new PatientAppointmentApiError(
      response.status,
      getErrorMessage(response.status, "Could not load your appointments. Please try again."),
    );
  }

  const data = appointmentsResponseSchema.parse(await response.json());
  return data.appointments;
}

// Returns the signed-in patient's own Cancelled appointments.
// The server filters by owner (from the JWT) and status; nothing is sent from here.
export async function getPatientCancelledAppointments(
  sessionUserId: string,
): Promise<PatientAppointment[]> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(`${API_BASE_URL}/api/v1/patient/appointments/cancelled`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new PatientAppointmentApiError(
      response.status,
      getErrorMessage(response.status, "Could not load your cancelled appointments. Please try again."),
    );
  }

  // Same response shape as the active list, so the same schema is reused.
  const data = appointmentsResponseSchema.parse(await response.json());
  return data.appointments;
}

// Cancels one of the patient's own appointments. The server checks ownership,
// status and payment; this function only sends the request.
export async function cancelPatientAppointment(
  appointmentId: string,
  sessionUserId: string,
): Promise<string> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(
    `${API_BASE_URL}/api/v1/patient/appointments/${encodeURIComponent(appointmentId)}/cancel`,
    {
      method: "PATCH",
      cache: "no-store",
      credentials: "include",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new PatientAppointmentApiError(
      response.status,
      getErrorMessage(response.status, "Could not cancel the appointment. Please try again."),
    );
  }

  const data = cancelResponseSchema.parse(await response.json());
  return data.appointmentStatus;
}
