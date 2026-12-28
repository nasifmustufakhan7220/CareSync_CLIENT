import { z } from "zod";

import { AuthTokenError, clearBearerToken, getBearerToken } from "@/lib/api/auth-token";
import { licenseDocumentInfoSchema } from "@/lib/api/license-document";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

export const USER_ROLES = ["PATIENT", "OPERATOR", "ADMIN"] as const;

const userItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  imageUrl: z.string().nullable(),
  role: z.enum(USER_ROLES),
  createdAt: z.string().nullable(),
  accountStatus: z.enum(["ACTIVE", "INACTIVE"]),
  // Null for users who are not operators.
  status: z.enum(["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"]).nullable(),
  verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED", "CANCELLED"]).nullable(),
  department: z.string().nullable(),
  specialtyTitle: z.string().nullable(),
});

const usersResponseSchema = z.object({
  items: z.array(userItemSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  totalPages: z.number(),
});

const userDetailsSchema = userItemSchema.extend({
  updatedAt: z.string().nullable(),
  operatorProfile: z
    .object({
      bmdcLicenseNumber: z.string().nullable(),
      consultationFeeBdt: z.number().nullable(),
      clinicAffiliation: z.string().nullable(),
      city: z.string().nullable(),
      experienceYears: z.number().nullable(),
      availability: z.array(z.string()),
      licenseDocument: licenseDocumentInfoSchema.nullable(),
      missingFields: z.array(z.string()),
    })
    .nullable(),
  // Decided by the server; the page only uses these to show or hide controls.
  permissions: z.object({
    canApprove: z.boolean(),
    canRejectOrCancel: z.boolean(),
    canRemoveBadge: z.boolean(),
    canActivate: z.boolean(),
    canDeactivate: z.boolean(),
    canChangeRole: z.boolean(),
  }),
});

export type UserRole = (typeof USER_ROLES)[number];
export type AdminUserItem = z.infer<typeof userItemSchema>;
export type AdminUsersPage = z.infer<typeof usersResponseSchema>;
export type AdminUserDetails = z.infer<typeof userDetailsSchema>;
export type VerificationAction = "APPROVE" | "REJECT" | "CANCEL" | "REVOKE";

export class AdminUsersApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AdminUsersApiError";
    this.status = status;
  }
}

// Text that is safe to show for any error thrown by the functions below.
export function getAdminErrorMessage(error: unknown, fallback: string): string {
  return error instanceof AdminUsersApiError || error instanceof AuthTokenError
    ? error.message
    : fallback;
}

// Sends one request to /api/v1/admin/users with the admin's Bearer token.
async function adminRequest(
  sessionUserId: string,
  path: string,
  body?: Record<string, string | null>,
): Promise<unknown> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(`${API_BASE_URL}/api/v1/admin/users${path}`, {
    method: body ? "PATCH" : "GET",
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.ok) return response.json();

  if (response.status === 401) {
    clearBearerToken();
    throw new AdminUsersApiError(401, "Your session has expired. Please sign in again.");
  }

  // 403, 404 and 409 carry a short reason written for the admin.
  let message = "Something went wrong. Please try again.";
  if ([403, 404, 409].includes(response.status)) {
    const data: unknown = await response.json().catch(() => null);
    const parsed = z.object({ message: z.string() }).safeParse(data);
    if (parsed.success) message = parsed.data.message;
  }
  throw new AdminUsersApiError(response.status, message);
}

export async function getAdminUsers(
  sessionUserId: string,
  filters: { role?: UserRole; verificationStatus?: "PENDING"; page: number },
): Promise<AdminUsersPage> {
  const query = new URLSearchParams({ page: String(filters.page) });
  if (filters.role) query.set("role", filters.role);
  if (filters.verificationStatus) query.set("verificationStatus", filters.verificationStatus);
  return usersResponseSchema.parse(await adminRequest(sessionUserId, `?${query}`));
}

export async function getAdminUser(sessionUserId: string, userId: string): Promise<AdminUserDetails> {
  return userDetailsSchema.parse(
    await adminRequest(sessionUserId, `/${encodeURIComponent(userId)}`),
  );
}

// The three updates below return the user as saved in the database.

export async function reviewOperator(
  sessionUserId: string,
  userId: string,
  action: VerificationAction,
  // From the details on screen; the server refuses if the user changed since then.
  updatedAt: string | null,
): Promise<AdminUserDetails> {
  const path = `/${encodeURIComponent(userId)}/verification`;
  return userDetailsSchema.parse(await adminRequest(sessionUserId, path, { action, updatedAt }));
}

export async function setAccountStatus(
  sessionUserId: string,
  userId: string,
  accountStatus: "ACTIVE" | "INACTIVE",
): Promise<AdminUserDetails> {
  const path = `/${encodeURIComponent(userId)}/account-status`;
  return userDetailsSchema.parse(await adminRequest(sessionUserId, path, { accountStatus }));
}

export async function changeUserRole(
  sessionUserId: string,
  userId: string,
  role: UserRole,
): Promise<AdminUserDetails> {
  const path = `/${encodeURIComponent(userId)}/role`;
  return userDetailsSchema.parse(await adminRequest(sessionUserId, path, { role }));
}
