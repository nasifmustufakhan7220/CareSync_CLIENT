import { z } from "zod";

// Same server URL used by the other client API helpers.
const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
).replace(/\/+$/, "");

const tokenResponseSchema = z.object({ token: z.string().min(1) });

// The Bearer JWT lives only in memory (never in localStorage/sessionStorage).
// The Better Auth cookie keeps the user signed in across page refreshes, so on a
// fresh page load we simply ask /api/v1/auth/token for a new in-memory JWT.
// This also means an XSS script cannot steal a long-lived token from storage.
let cachedToken: { token: string; userId: string } | null = null;

export class AuthTokenError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AuthTokenError";
    this.status = status;
  }
}

// Clears the in-memory token (called on logout or when the server rejects it).
export function clearBearerToken(): void {
  cachedToken = null;
}

// Returns a cached token only when it belongs to the currently signed-in user.
function getCachedToken(sessionUserId: string): string | null {
  return cachedToken?.userId === sessionUserId ? cachedToken.token : null;
}

// Returns the D-023 Bearer JWT for the signed-in Better Auth user.
// The browser sends its session cookie; the server signs the JWT (never the client).
export async function getBearerToken(sessionUserId: string): Promise<string> {
  const cached = getCachedToken(sessionUserId);
  if (cached) return cached;

  const response = await fetch(`${API_BASE_URL}/api/v1/auth/token`, {
    method: "POST",
    cache: "no-store",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    clearBearerToken();
    const message =
      response.status === 403
        ? "Your account is deactivated. Please contact support."
        : "Your session has expired. Please sign in again.";
    throw new AuthTokenError(response.status, message);
  }

  const { token } = tokenResponseSchema.parse(await response.json());
  cachedToken = { token, userId: sessionUserId };
  return token;
}
