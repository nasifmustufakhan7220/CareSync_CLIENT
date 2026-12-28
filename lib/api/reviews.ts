import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

export const COMMENT_MAX_LENGTH = 500;

const reviewSchema = z.object({
  id: z.string(),
  patientName: z.string(),
  stars: z.number().int().min(1).max(5),
  comment: z.string(),
  createdAt: z.string(),
});

export type DoctorReview = z.infer<typeof reviewSchema>;

export class ReviewApiError extends Error {}

const ERROR_MESSAGES: Record<number, string> = {
  401: "Your session has expired. Please sign in again.",
  403: "Only patients can rate a doctor.",
  404: "Appointment not found.",
  409: "This appointment has already been rated or is not completed.",
  422: "Please choose 1 to 5 stars and keep the comment short.",
};

// Rates one completed appointment. The server finds the doctor from the appointment.
export async function submitReview(
  appointmentId: string,
  review: { stars: number; comment: string },
  sessionUserId: string,
): Promise<void> {
  const token = await getBearerToken(sessionUserId);
  const response = await fetch(
    `${API_BASE_URL}/api/v1/patient/appointments/${encodeURIComponent(appointmentId)}/review`,
    {
      method: "POST",
      cache: "no-store",
      credentials: "include",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(review),
    },
  );
  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new ReviewApiError(
      ERROR_MESSAGES[response.status] ?? "Could not save your rating. Please try again.",
    );
  }
}

// Public: the latest written reviews of one doctor.
export async function getDoctorReviews(doctorId: string): Promise<DoctorReview[]> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/all-doctors/${encodeURIComponent(doctorId)}/reviews`,
    { cache: "no-store", headers: { Accept: "application/json" } },
  );
  if (!response.ok) throw new ReviewApiError("Could not load reviews.");
  return z.object({ reviews: z.array(reviewSchema) }).parse(await response.json()).reviews;
}
