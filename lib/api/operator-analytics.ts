import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

const paymentSchema = z.object({
  transactionId: z.string(),
  patientName: z.string(),
  amountBdt: z.number(),
  status: z.enum(["Paid", "Unpaid"]),
  outcome: z.enum(["OPEN", "SUCCESS", "FAILED", "CANCELLED", "EXPIRED"]),
  needsRefund: z.boolean(),
  appointmentStatus: z.string(),
  appointmentDate: z.string(),
  startTime: z.string(),
  date: z.string(),
});

const analyticsSchema = z.object({
  totalAppointments: z.number(),
  totalRevenueBdt: z.number(),
  awaitingCompletionBdt: z.number(),
  averageRating: z.number().nullable(),
  reviewCount: z.number(),
  monthlyAppointments: z.array(z.object({ month: z.string(), appointments: z.number() })),
  paidPatients: z.number(),
  payments: z.array(paymentSchema),
});

export type OperatorPayment = z.infer<typeof paymentSchema>;
export type OperatorAnalytics = z.infer<typeof analyticsSchema>;

export class OperatorAnalyticsApiError extends Error {}

// Returns the signed-in operator's own numbers and payments.
// No ID is sent: the server finds the operator from the JWT.
export async function getOperatorAnalytics(sessionUserId: string): Promise<OperatorAnalytics> {
  const token = await getBearerToken(sessionUserId);
  const response = await fetch(`${API_BASE_URL}/api/v1/analytics/operator`, {
    cache: "no-store",
    credentials: "include",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new OperatorAnalyticsApiError(
      response.status === 401
        ? "Your session has expired. Please sign in again."
        : response.status === 403
          ? "Only operators can view this page."
          : "Could not load your analytics. Please try again.",
    );
  }
  return analyticsSchema.parse(await response.json());
}
