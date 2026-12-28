import { z } from "zod";

import { AuthTokenError, clearBearerToken, getBearerToken } from "@/lib/api/auth-token";
import { licenseDocumentInfoSchema } from "@/lib/api/license-document";
import type { OperatorFieldsInput } from "@/lib/validation/register.schema";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

const profileSchema = z.object({
  name: z.string(),
  email: z.string(),
  role: z.enum(["PATIENT", "OPERATOR", "ADMIN"]),
  phone: z.string(),
  bio: z.string(),
  image: z.string().nullable(),
  // Null for users who are not operators.
  doctor: z
    .object({
      department: z.string(),
      specialtyTitle: z.string(),
      bmdcLicenseNumber: z.string(),
      consultationFeeBdt: z.number().nullable(),
      clinicAffiliation: z.string(),
      city: z.string(),
    })
    .nullable(),
  applicationStatus: z.enum(["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"]).nullable(),
  // The operator's uploaded medical license file, or null.
  licenseDocument: licenseDocumentInfoSchema.nullable(),
});

export type Profile = z.infer<typeof profileSchema>;

export type ProfileUpdate = {
  name: string;
  phone: string;
  bio: string;
  image: string | null;
  doctor?: OperatorFieldsInput;
};

export class ProfileApiError extends Error {}

export function getProfileErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ProfileApiError || error instanceof AuthTokenError
    ? error.message
    : fallback;
}

async function profileRequest(sessionUserId: string, update?: ProfileUpdate): Promise<Profile> {
  const token = await getBearerToken(sessionUserId);

  const response = await fetch(`${API_BASE_URL}/api/v1/profile`, {
    method: update ? "PATCH" : "GET",
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(update ? { "Content-Type": "application/json" } : {}),
    },
    body: update ? JSON.stringify(update) : undefined,
  });

  if (response.ok) return profileSchema.parse(await response.json());

  switch (response.status) {
    case 401:
      clearBearerToken();
      throw new ProfileApiError("Your session has expired. Please sign in again.");
    case 403:
      throw new ProfileApiError("Your account is deactivated. Please contact support.");
    case 409:
      throw new ProfileApiError("Your account was changed in the meantime. Reload the page and try again.");
    case 422:
      throw new ProfileApiError("Some details are not valid. Check the form and try again.");
    default:
      throw new ProfileApiError("Something went wrong. Please try again.");
  }
}

// Both work only on the signed-in user's own profile; no user ID is sent.
export function getProfile(sessionUserId: string): Promise<Profile> {
  return profileRequest(sessionUserId);
}

export function updateProfile(sessionUserId: string, update: ProfileUpdate): Promise<Profile> {
  return profileRequest(sessionUserId, update);
}
