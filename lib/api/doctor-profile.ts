import {
  availableSlotsResponseSchema,
  createBookingRequestSchema,
  createBookingResponseSchema,
  doctorProfileSchema,
  type AvailableSlot,
  type CreateBookingRequest,
  type CreateBookingResponse,
  type DoctorProfile,
} from "@/lib/validation/doctor-profile.schema"
import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "")

// MongoDB ObjectId format used by the CareSync server.
export function isValidDoctorId(id: string): boolean {
  return /^[a-f\d]{24}$/i.test(id)
}

export type DoctorProfileResult =
  | { status: "ok"; doctor: DoctorProfile }
  | { status: "not_found" }
  | { status: "error" }

// Called by the dynamic route's Server Component.
// Returns a result object instead of throwing so the page can render a clear state.
export async function fetchDoctorProfile(id: string): Promise<DoctorProfileResult> {
  if (!isValidDoctorId(id)) {
    return { status: "not_found" }
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/all-doctors/${encodeURIComponent(id)}`,
      {
        cache: "no-store",
        credentials: "include",
        headers: { Accept: "application/json" },
      }
    )

    if (response.status === 404) {
      return { status: "not_found" }
    }
    if (!response.ok) {
      return { status: "error" }
    }

    return {
      status: "ok",
      doctor: doctorProfileSchema.parse(await response.json()),
    }
  } catch {
    return { status: "error" }
  }
}

// Called from the client UI to load real slots for the selected doctor.
export async function fetchAvailableSlots(doctorId: string): Promise<AvailableSlot[]> {
  const searchParams = new URLSearchParams({ doctorId })

  const response = await fetch(
    `${API_BASE_URL}/api/v1/slots?${searchParams.toString()}`,
    {
      cache: "no-store",
      credentials: "include",
      headers: { Accept: "application/json" },
    }
  )

  if (!response.ok) {
    throw new Error("Could not load available slots. Please try again.")
  }

  return availableSlotsResponseSchema.parse(await response.json()).items
}

export class BookingApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = "BookingApiError"
    this.status = status
  }
}

function getBookingErrorMessage(status: number): string {
  switch (status) {
    case 400:
    case 422:
      return "Please review your booking details and try again."
    case 401:
      return "Please sign in to book an appointment."
    case 403:
      return "You are not allowed to book this appointment."
    case 404:
      return "This slot is no longer available. Please refresh and choose another time."
    case 409:
      return "This slot was just booked. Please choose another time."
    default:
      return "Could not start your booking. Please try again."
  }
}

// Creates the pending appointment and returns the Stripe checkout URL.
// Auth uses the existing Better Auth cookie session; Bearer JWT transport will be
// aligned here once the backend booking contract is approved (D-023).
export async function createBooking(
  sessionUserId: string,
  input: CreateBookingRequest
): Promise<CreateBookingResponse> {
  const payload = createBookingRequestSchema.parse(input);
  const token = await getBearerToken(sessionUserId); // Assume this function retrieves the JWT for the user


  const response = await fetch(`${API_BASE_URL}/api/v1/booking/createBooking`, {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    if(response.status === 401){
      clearBearerToken(); // Clear the cached token if unauthorized
    }
    throw new BookingApiError(response.status, getBookingErrorMessage(response.status));
  }

  return createBookingResponseSchema.parse(await response.json())
}
