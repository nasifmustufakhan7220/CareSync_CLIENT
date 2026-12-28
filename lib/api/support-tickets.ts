import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";
import type { SupportTicketInput } from "@/lib/validation/support-ticket.schema";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

const ticketSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string(),
  subject: z.string(),
  message: z.string(),
  status: z.enum(["Open", "Resolved"]),
  createdAt: z.string(),
  resolvedAt: z.string().nullable(),
});

const listSchema = z.object({
  tickets: z.array(ticketSchema),
  summary: z.object({ open: z.number(), resolved: z.number() }),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  totalPages: z.number(),
});

export type SupportTicket = z.infer<typeof ticketSchema>;
export type SupportTicketList = z.infer<typeof listSchema>;
export type TicketStatusFilter = "Open" | "Resolved" | null;

export class SupportTicketApiError extends Error {}

const MESSAGES: Record<number, string> = {
  401: "Your session has expired. Please sign in again.",
  403: "Only admins can manage support tickets.",
  404: "This ticket no longer exists. Please refresh.",
  409: "This ticket is already resolved.",
  422: "Please check the subject and message.",
  429: "You have sent several messages. Please wait a few minutes.",
};

async function send(sessionUserId: string, path: string, method: "GET" | "POST" | "PATCH", body?: object) {
  const token = await getBearerToken(sessionUserId);
  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    method,
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new SupportTicketApiError(MESSAGES[response.status] ?? "Something went wrong. Please try again.");
  }
  return response.json() as Promise<unknown>;
}

// Any signed-in user. Name and email are not sent: the server reads them from the account.
export async function sendSupportTicket(sessionUserId: string, input: SupportTicketInput): Promise<void> {
  await send(sessionUserId, "/support-tickets", "POST", input);
}

// Admin only.
export async function getAdminTickets(
  sessionUserId: string,
  status: TicketStatusFilter,
  page: number,
): Promise<SupportTicketList> {
  const query = new URLSearchParams({ page: String(page) });
  if (status) query.set("status", status);
  return listSchema.parse(await send(sessionUserId, `/admin/support-tickets?${query}`, "GET"));
}

// Admin only. A resolved ticket cannot be opened again.
export async function resolveTicket(sessionUserId: string, ticketId: string): Promise<void> {
  await send(sessionUserId, `/admin/support-tickets/${encodeURIComponent(ticketId)}/resolve`, "PATCH");
}
