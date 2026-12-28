import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";
import {
  createOperatorSlotSchema,
  type CreateOperatorSlotInput,
} from "@/lib/validation/operator-slot.schema";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

// Shape of the 201 response documented in docs/api-contracts.md.
const createdSlotSchema = z.object({
  id: z.string(),
  doctorId: z.string(),
  doctorName: z.string(),
  clinicAffiliation: z.string(),
  date: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  consultationFee: z.number(),
  consultationMode: z.enum(["IN_PERSON", "ONLINE"]),
  createdBy: z.object({ operatorId: z.string() }),
  status: z.literal("Available"),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CreatedOperatorSlot = z.infer<typeof createdSlotSchema>;

// Shape of the GET 200 response documented in docs/api-contracts.md.
// List items do not include createdBy.
const operatorSlotListItemSchema = z.object({
  id: z.string(),
  doctorId: z.string(),
  doctorName: z.string(),
  clinicAffiliation: z.string(),
  date: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  consultationFee: z.number(),
  consultationMode: z.enum(["IN_PERSON", "ONLINE"]),
  // A slot becomes "Booked" when a patient books it (Booking.service.ts on the server).
  status: z.enum(["Available", "Booked"]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const operatorSlotsResponseSchema = z.object({
  items: z.array(operatorSlotListItemSchema),
  total: z.number(),
});

export type OperatorSlotListItem = z.infer<typeof operatorSlotListItemSchema>;
export type OperatorSlotsResponse = z.infer<typeof operatorSlotsResponseSchema>;

export class OperatorSlotApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "OperatorSlotApiError";
    this.status = status;
  }
}

// Fallback messages used when the server does not send a usable message.
const CREATE_FALLBACK_MESSAGES = {
  validation: "Please check the highlighted fields.",
  other: "Could not create the slot. Please try again.",
};

const LIST_FALLBACK_MESSAGES = {
  validation: "Could not load your slots. Please refresh the page.",
  other: "Could not load your slots. Please try again.",
};

// Turns the server's error response into a clear, friendly message.
function readErrorMessage(
  status: number,
  body: unknown,
  fallback: { validation: string; other: string } = CREATE_FALLBACK_MESSAGES,
): string {
  if (
    typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof body.message === "string"
  ) {
    if (status === 422 && "issues" in body && Array.isArray(body.issues)) {
      const firstIssue = body.issues[0] as { message?: unknown } | undefined;
      if (typeof firstIssue?.message === "string") return firstIssue.message;
    }
    if (status === 409 || status === 403) return body.message;
  }

  switch (status) {
    case 401:
      return "Your session has expired. Please sign in again.";
    case 422:
      return fallback.validation;
    default:
      return fallback.other;
  }
}

// Reads the JSON error body if there is one; otherwise returns null.
async function readErrorBody(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

// Creates an Available consultation slot for the signed-in operator.
// The sessionUserId is used only to pick the right in-memory Bearer token;
// identity, doctor and clinic always come from the verified server session/JWT.
export async function createOperatorSlot(
  input: CreateOperatorSlotInput,
  sessionUserId: string,
): Promise<CreatedOperatorSlot> {
  const payload = createOperatorSlotSchema.parse(input);
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(`${API_BASE_URL}/api/v1/operator/slots`, {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    // A 401 means the token is expired or invalid; drop it so the next try fetches a new one.
    if (response.status === 401) clearBearerToken();

    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // Non-JSON error: use the default message below.
    }

    throw new OperatorSlotApiError(
      response.status,
      readErrorMessage(response.status, body),
    );
  }

  return createdSlotSchema.parse(await response.json());
}

// Returns the signed-in operator's own consultation slots.
// No query parameters or body are sent: the server finds the operator from the JWT.
export async function getOperatorSlots(
  sessionUserId: string,
): Promise<OperatorSlotsResponse> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(`${API_BASE_URL}/api/v1/operator/slots`, {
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

    const body = await readErrorBody(response);
    throw new OperatorSlotApiError(
      response.status,
      readErrorMessage(response.status, body, LIST_FALLBACK_MESSAGES),
    );
  }

  return operatorSlotsResponseSchema.parse(await response.json());
}
