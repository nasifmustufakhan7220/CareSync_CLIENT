"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import { clearBearerToken, getBearerToken } from "@/lib/api/auth-token";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

export const NAME_MAX_LENGTH = 60;
export const DESCRIPTION_MAX_LENGTH = 200;

// Shown only until the real list arrives from the server (the six from D-013).
const DEFAULT_NAMES = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
];

const departmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  doctorCount: z.number(),
});
const listSchema = z.object({ departments: z.array(departmentSchema) });

export type Department = z.infer<typeof departmentSchema>;
export type DepartmentInput = { name: string; description: string };

export class DepartmentApiError extends Error {}

// Public list. doctorCount = doctors that patients can see in that department.
export async function getDepartments(): Promise<Department[]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/departments`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new DepartmentApiError("Could not load the departments.");
  return listSchema.parse(await response.json()).departments;
}

// Loads the public list once. `departments` is null while loading or after an error.
export function useDepartments(): { departments: Department[] | null; failed: boolean } {
  const [departments, setDepartments] = useState<Department[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getDepartments().then(
      (items) => active && setDepartments(items),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, []);

  return { departments, failed };
}

// Department names for select boxes. The server checks the chosen name again.
export function useDepartmentNames(): string[] {
  const { departments } = useDepartments();
  return departments ? departments.map((item) => item.name) : DEFAULT_NAMES;
}

// ----- Admin only (the server checks the ADMIN role on every call) -----

async function adminRequest(
  sessionUserId: string,
  path: string,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  body?: DepartmentInput,
): Promise<unknown> {
  const token = await getBearerToken(sessionUserId);
  const response = await fetch(`${API_BASE_URL}/api/v1/admin/departments${path}`, {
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
    // 409 messages are written for the admin by the server (duplicate name,
    // doctors still assigned, last department).
    const serverMessage =
      response.status === 409
        ? ((await response.json().catch(() => null)) as { message?: string } | null)?.message
        : undefined;
    throw new DepartmentApiError(
      serverMessage ??
        (response.status === 401
          ? "Your session has expired. Please sign in again."
          : response.status === 403
            ? "Only admins can manage departments."
            : response.status === 404
              ? "This department no longer exists. Please refresh."
              : response.status === 422
                ? "Please check the name and description."
                : "Could not save the change. Please try again."),
    );
  }
  return response.json();
}

// Every user in the department is counted here, not only the visible doctors.
export async function getAdminDepartments(sessionUserId: string): Promise<Department[]> {
  return listSchema.parse(await adminRequest(sessionUserId, "", "GET")).departments;
}

export async function createDepartment(sessionUserId: string, input: DepartmentInput): Promise<void> {
  await adminRequest(sessionUserId, "", "POST", input);
}

export async function updateDepartment(
  sessionUserId: string,
  departmentId: string,
  input: DepartmentInput,
): Promise<void> {
  await adminRequest(sessionUserId, `/${encodeURIComponent(departmentId)}`, "PATCH", input);
}

// reassignToId: the department that receives this department's doctors.
export async function deleteDepartment(
  sessionUserId: string,
  departmentId: string,
  reassignToId: string | null,
): Promise<void> {
  const query = reassignToId ? `?reassignTo=${encodeURIComponent(reassignToId)}` : "";
  await adminRequest(sessionUserId, `/${encodeURIComponent(departmentId)}${query}`, "DELETE");
}
