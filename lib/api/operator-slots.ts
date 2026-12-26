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

export class OperatorSlotApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "OperatorSlotApiError";
    this.status = status;
  }
}

// Turns the server's error response into a clear, friendly message for the form.
function readErrorMessage(status: number, body: unknown): string {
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
      return "Please check the highlighted fields.";
    default:
      return "Could not create the slot. Please try again.";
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
