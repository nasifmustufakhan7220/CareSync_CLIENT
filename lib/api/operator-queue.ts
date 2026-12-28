import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

// The only three consultation progress values (mirrors the server rule).
export const CONSULTATION_PROGRESS_VALUES = ["PENDING", "IN_PROGRESS", "COMPLETED"] as const;
export type ConsultationProgress = (typeof CONSULTATION_PROGRESS_VALUES)[number];

// Whether the patient came to the consultation (mirrors the server rule).
export const ATTENDANCE_VALUES = ["ATTENDED", "NOT_ATTENDED"] as const;
export type Attendance = (typeof ATTENDANCE_VALUES)[number];

// Shape of one queue row returned by GET /api/v1/operator/queue.
const queueItemSchema = z.object({
  appointmentId: z.string(),
  patientName: z.string(),
  doctorName: z.string(),
  appointmentDate: z.string(),
  startTime: z.string(),
  consultationMode: z.string(),
  consultationProgress: z.enum(CONSULTATION_PROGRESS_VALUES),
  // null means the doctor has not marked attendance yet.
  attendance: z.enum(ATTENDANCE_VALUES).nullable(),
  // Shown exactly as the server stores them (for example "Pending", "Unpaid").
  bookingStatus: z.string(),
  paymentStatus: z.string(),
  // True when a prescription or notes already exist for this appointment.
  hasPrescription: z.boolean(),
});

const queueResponseSchema = z.object({
  queue: z.array(queueItemSchema),
});

const updateProgressResponseSchema = z.object({
  appointmentId: z.string(),
  consultationProgress: z.enum(CONSULTATION_PROGRESS_VALUES),
  // "Completed" after progress COMPLETED, otherwise "Confirmed".
  bookingStatus: z.string(),
});

export type OperatorQueueItem = z.infer<typeof queueItemSchema>;

export class OperatorQueueApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "OperatorQueueApiError";
    this.status = status;
  }
}

// Picks a friendly message for each error status.
function getErrorMessage(status: number, fallback: string): string {
  switch (status) {
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "Only operators can view this page.";
    case 404:
      return "Appointment not found.";
    case 409:
      return "Only confirmed appointments can be updated. Please refresh the page.";
    default:
      return fallback;
  }
}

// Returns the signed-in operator's own patient queue.
// No IDs are sent: the server finds the operator from the JWT.
export async function getOperatorQueue(sessionUserId: string): Promise<OperatorQueueItem[]> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(`${API_BASE_URL}/api/v1/operator/queue`, {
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
    throw new OperatorQueueApiError(
      response.status,
      getErrorMessage(response.status, "Could not load your patients. Please try again."),
    );
  }

  const data = queueResponseSchema.parse(await response.json());
  return data.queue;
}

// Changes the consultation progress of one appointment in the operator's queue.
export async function updateConsultationProgress(
  appointmentId: string,
  consultationProgress: ConsultationProgress,
  sessionUserId: string,
): Promise<Pick<OperatorQueueItem, "consultationProgress" | "bookingStatus">> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(
    `${API_BASE_URL}/api/v1/operator/queue/${encodeURIComponent(appointmentId)}/progress`,
    {
      method: "PATCH",
      cache: "no-store",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ consultationProgress }),
    },
  );

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new OperatorQueueApiError(
      response.status,
      getErrorMessage(response.status, "Could not update progress. Please try again."),
    );
  }

  const data = updateProgressResponseSchema.parse(await response.json());
  return { consultationProgress: data.consultationProgress, bookingStatus: data.bookingStatus };
}

const updateAttendanceResponseSchema = z.object({
  appointmentId: z.string(),
  attendance: z.enum(ATTENDANCE_VALUES),
});

// Marks whether the patient attended one appointment in the operator's queue.
export async function updateAttendance(
  appointmentId: string,
  attendance: Attendance,
  sessionUserId: string,
): Promise<Attendance> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(
    `${API_BASE_URL}/api/v1/operator/queue/${encodeURIComponent(appointmentId)}/attendance`,
    {
      method: "PATCH",
      cache: "no-store",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ attendance }),
    },
  );

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new OperatorQueueApiError(
      response.status,
      response.status === 409
        ? "Attendance can be marked after the appointment is confirmed. Please refresh the page."
        : getErrorMessage(response.status, "Could not save attendance. Please try again."),
    );
  }

  return updateAttendanceResponseSchema.parse(await response.json()).attendance;
}

const patientDetailsSchema = z.object({
  patient: z.object({
    appointmentId: z.string(),
    patientName: z.string(),
    contactPhone: z.string(),
    symptoms: z.string(),
    medicalHistory: z.string(),
    previousVisits: z.array(
      z.object({ appointmentId: z.string(), appointmentDate: z.string(), startTime: z.string() }),
    ),
  }),
});

export type QueuePatientDetails = z.infer<typeof patientDetailsSchema>["patient"];

// Symptoms and medical history the patient wrote when booking one of the
// operator's own confirmed or completed appointments.
export async function getQueuePatientDetails(
  appointmentId: string,
  sessionUserId: string,
): Promise<QueuePatientDetails> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(
    `${API_BASE_URL}/api/v1/operator/queue/${encodeURIComponent(appointmentId)}/patient`,
    {
      method: "GET",
      cache: "no-store",
      credentials: "include",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    },
  );

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new OperatorQueueApiError(
      response.status,
      response.status === 409
        ? "Patient details are available after the appointment is confirmed."
        : getErrorMessage(response.status, "Could not load the patient details. Please try again."),
    );
  }

  return patientDetailsSchema.parse(await response.json()).patient;
}
