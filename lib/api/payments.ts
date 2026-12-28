import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

// Only real SSLCommerz pages may be opened for payment.
const checkoutSchema = z.object({
  checkoutUrl: z.url({ protocol: /^https$/, hostname: /(^|\.)sslcommerz\.com$/ }),
});

const paymentSchema = z.object({
  transactionId: z.string(),
  amountBdt: z.number(),
  status: z.enum(["Paid", "Unpaid"]),
  outcome: z.enum(["OPEN", "SUCCESS", "FAILED", "CANCELLED", "EXPIRED"]),
  // The money arrived but the appointment could not be kept.
  needsRefund: z.boolean(),
  method: z.string().nullable(),
  createdAt: z.string(),
  paidAt: z.string().nullable(),
  appointment: z.object({
    doctorName: z.string(),
    date: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    status: z.string(),
  }),
});

export type Payment = z.infer<typeof paymentSchema>;

export class PaymentApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "PaymentApiError";
    this.status = status;
  }
}

const ERROR_MESSAGES: Record<number, string> = {
  401: "Your session has expired. Please sign in again.",
  403: "Only patients can view payments.",
  404: "Payment not found.",
  409: "This appointment can no longer be paid.",
  502: "The payment service did not respond. Please try again.",
  503: "Online payment is not available yet.",
};

// Every payment request: adds the JWT, turns errors into friendly messages and
// checks the shape of the answer.
async function request<T>(
  schema: z.ZodType<T>,
  path: string,
  sessionUserId: string,
  method: "GET" | "POST" = "GET",
): Promise<T> {
  const token = await getBearerToken(sessionUserId);
  const response = await fetch(`${API_BASE_URL}/api/v1/patient/${path}`, {
    method,
    cache: "no-store",
    credentials: "include",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new PaymentApiError(
      response.status,
      ERROR_MESSAGES[response.status] ?? "Something went wrong. Please try again.",
    );
  }
  return schema.parse(await response.json());
}

// Returns the SSLCommerz page for one unpaid appointment. The server sets the amount.
export async function startPayment(appointmentId: string, sessionUserId: string): Promise<string> {
  const path = `appointments/${encodeURIComponent(appointmentId)}/payment`;
  return (await request(checkoutSchema, path, sessionUserId, "POST")).checkoutUrl;
}

export async function getPayments(sessionUserId: string): Promise<Payment[]> {
  const schema = z.object({ payments: z.array(paymentSchema) });
  return (await request(schema, "payments", sessionUserId)).payments;
}

export function getPayment(transactionId: string, sessionUserId: string): Promise<Payment> {
  return request(paymentSchema, `payments/${encodeURIComponent(transactionId)}`, sessionUserId);
}
