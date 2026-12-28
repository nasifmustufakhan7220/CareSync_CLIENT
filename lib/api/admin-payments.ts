import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

const paymentSchema = z.object({
  transactionId: z.string(),
  bookingId: z.string(),
  patientName: z.string(),
  doctorName: z.string(),
  amountBdt: z.number(),
  status: z.enum(["Paid", "Unpaid"]),
  outcome: z.enum(["OPEN", "SUCCESS", "FAILED", "CANCELLED", "EXPIRED"]),
  needsRefund: z.boolean(),
  method: z.string().nullable(),
  bankTransactionId: z.string().nullable(),
  appointmentStatus: z.string().nullable(),
  createdAt: z.string(),
  paidAt: z.string().nullable(),
});

const listSchema = z.object({
  payments: z.array(paymentSchema),
  summary: z.object({
    totalRecords: z.number(),
    paidRecords: z.number(),
    unpaidRecords: z.number(),
    paidAmountBdt: z.number(),
    refundsNeeded: z.number(),
  }),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  totalPages: z.number(),
});

export type AdminPayment = z.infer<typeof paymentSchema>;
export type AdminPaymentList = z.infer<typeof listSchema>;
export type PaymentStatusFilter = "Paid" | "Unpaid" | null;

export class AdminPaymentsApiError extends Error {}

// One page of all payment records. The server allows this for admins only.
export async function getAdminPayments(
  sessionUserId: string,
  status: PaymentStatusFilter,
  page: number,
): Promise<AdminPaymentList> {
  const token = await getBearerToken(sessionUserId);
  const query = new URLSearchParams({ page: String(page) });
  if (status) query.set("status", status);

  const response = await fetch(`${API_BASE_URL}/api/v1/admin/payments?${query}`, {
    cache: "no-store",
    credentials: "include",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new AdminPaymentsApiError(
      response.status === 401
        ? "Your session has expired. Please sign in again."
        : response.status === 403
          ? "Only admins can view this page."
          : "Could not load the payment records. Please try again.",
    );
  }
  return listSchema.parse(await response.json());
}
