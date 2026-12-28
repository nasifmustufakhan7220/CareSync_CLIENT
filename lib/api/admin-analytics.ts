import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

const analyticsSchema = z.object({
  totalRevenueBdt: z.number(),
  activeAppointments: z.number(),
  totalUsers: z.number(),
  patients: z.number(),
  operators: z.number(),
  admins: z.number(),
  topSpecialties: z.array(
    z.object({
      name: z.string(),
      averageRating: z.number(),
      reviewCount: z.number(),
      doctors: z.number(),
    }),
  ),
});

export type AdminAnalytics = z.infer<typeof analyticsSchema>;

export class AdminAnalyticsApiError extends Error {}

// Returns the platform totals. The server allows this for admins only.
export async function getAdminAnalytics(sessionUserId: string): Promise<AdminAnalytics> {
  const token = await getBearerToken(sessionUserId);
  const response = await fetch(`${API_BASE_URL}/api/v1/analytics/admin`, {
    cache: "no-store",
    credentials: "include",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new AdminAnalyticsApiError(
      response.status === 401
        ? "Your session has expired. Please sign in again."
        : response.status === 403
          ? "Only admins can view this page."
          : "Could not load the analytics. Please try again.",
    );
  }
  return analyticsSchema.parse(await response.json());
}
