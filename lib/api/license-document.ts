import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";
import { formatDateTime } from "@/lib/receipt";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

// Same limits as the server (D-054). The server checks them again.
export const LICENSE_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png"];
export const LICENSE_FILE_MAX_BYTES = 4 * 1024 * 1024;

// What the server tells us about an uploaded file. The file itself is fetched separately.
export const licenseDocumentInfoSchema = z.object({
  contentType: z.string(),
  size: z.number(),
  uploadedAt: z.string(),
});
export type LicenseDocumentInfo = z.infer<typeof licenseDocumentInfoSchema>;

export class LicenseDocumentApiError extends Error {}

const TYPE_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG image",
  "image/png": "PNG image",
};

// For example "PDF, 240 KB, uploaded 29 Dec 2026, 10:30".
export function describeLicenseDocument(info: LicenseDocumentInfo): string {
  const size =
    info.size >= 1024 * 1024
      ? `${(info.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(info.size / 1024))} KB`;
  const uploaded = info.uploadedAt ? `, uploaded ${formatDateTime(info.uploadedAt)}` : "";
  return `${TYPE_LABELS[info.contentType] ?? "File"}, ${size}${uploaded}`;
}

// Quick check before uploading. Returns a message, or null when the file is fine.
export function checkLicenseFile(file: File): string | null {
  if (!LICENSE_FILE_TYPES.includes(file.type)) return "Choose a PDF, JPG or PNG file.";
  if (file.size > LICENSE_FILE_MAX_BYTES) return "The file must be 4 MB or smaller.";
  if (file.size === 0) return "This file is empty.";
  return null;
}

const MESSAGES: Record<number, string> = {
  401: "Your session has expired. Please sign in again.",
  403: "You are not allowed to do this.",
  404: "No license document has been uploaded.",
  409: "Your account was changed in the meantime. Reload the page and try again.",
  413: "The file must be 4 MB or smaller.",
  415: "Choose a PDF, JPG or PNG file.",
  422: "This is not a real PDF, JPG or PNG file.",
  429: "You have uploaded several files. Please wait a few minutes.",
};

async function send(sessionUserId: string, path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getBearerToken(sessionUserId);
  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...init,
    cache: "no-store",
    credentials: "include",
    headers: { ...init.headers, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    if (response.status === 401) clearBearerToken();
    throw new LicenseDocumentApiError(MESSAGES[response.status] ?? "Something went wrong. Please try again.");
  }
  return response;
}

// Operator: upload or replace the own document. The file is the request body.
export async function uploadLicenseDocument(sessionUserId: string, file: File): Promise<LicenseDocumentInfo> {
  const response = await send(sessionUserId, "/profile/license-document", {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  const data = z.object({ licenseDocument: licenseDocumentInfoSchema }).parse(await response.json());
  return data.licenseDocument;
}

// Operator: remove the own document.
export async function removeLicenseDocument(sessionUserId: string): Promise<void> {
  await send(sessionUserId, "/profile/license-document", { method: "DELETE" });
}

// Opens a private document in a new tab. The file has no public link: it is
// downloaded with the signed-in user's token and shown from memory.
// adminViewUserId: an admin looking at that operator; leave empty for the own document.
export async function openLicenseDocument(sessionUserId: string, adminViewUserId?: string): Promise<void> {
  // Open the tab right away (inside the click), or the browser blocks it as a pop-up.
  const tab = window.open("about:blank", "_blank");
  try {
    const path = adminViewUserId
      ? `/admin/users/${encodeURIComponent(adminViewUserId)}/license-document`
      : "/profile/license-document";
    const response = await send(sessionUserId, path);
    const url = URL.createObjectURL(await response.blob());
    if (tab) tab.location.href = url;
    else window.location.assign(url);
    // Free the memory after the tab has had time to load the file.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
