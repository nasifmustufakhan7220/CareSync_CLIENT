import { NextResponse, type NextRequest } from "next/server";

// Runs on the server before any /dashboard page is sent to the browser.
// - Not signed in            -> the login page.
// - Signed in, another role's dashboard -> the user's own dashboard.
// This is for a better experience only. The real protection is the Express
// server: every API checks the JWT, the role and ownership again.

// The same server address next.config.ts uses for its rewrites.
const API_BASE_URL = (process.env.API_PROXY_TARGET ?? "http://localhost:5000").replace(/\/+$/, "");

type Role = "PATIENT" | "OPERATOR" | "ADMIN";

// First page of each role's dashboard.
const DASHBOARD_HOME: Record<Role, string> = {
  PATIENT: "/dashboard/patient/my-appointments",
  OPERATOR: "/dashboard/operator",
  ADMIN: "/dashboard/admin",
};

// Which role owns a dashboard path. null = every signed-in user (for example /dashboard/profile).
function getRoleForPath(pathname: string): Role | null {
  if (pathname === "/dashboard/patient" || pathname.startsWith("/dashboard/patient/")) return "PATIENT";
  if (pathname === "/dashboard/operator" || pathname.startsWith("/dashboard/operator/")) return "OPERATOR";
  if (pathname === "/dashboard/admin" || pathname.startsWith("/dashboard/admin/")) return "ADMIN";
  return null;
}

// Better Auth names its cookie "better-auth.session_token" ("__Secure-" in front on HTTPS).
function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((cookie) => cookie.name.endsWith("better-auth.session_token"));
}

// Asks the server who the cookie belongs to.
// Returns the role, null when nobody is signed in, or "unknown" when the server did not answer.
async function getSessionRole(request: NextRequest): Promise<Role | null | "unknown"> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/get-session`, {
      headers: { cookie: request.headers.get("cookie") ?? "", accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return "unknown";

    const data = (await response.json()) as { user?: { role?: string } } | null;
    if (!data?.user) return null;

    const role = data.user.role;
    return role === "OPERATOR" || role === "ADMIN" ? role : "PATIENT";
  } catch {
    return "unknown";
  }
}

function redirectToLogin(request: NextRequest): NextResponse {
  const loginUrl = new URL("/login", request.url);
  // Remember the page so the login form can bring the user back to it.
  loginUrl.searchParams.set("redirect", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export async function proxy(request: NextRequest) {
  // No cookie at all: certainly not signed in, so no need to ask the server.
  if (!hasSessionCookie(request)) return redirectToLogin(request);

  const role = await getSessionRole(request);

  // The server could not be reached (or is rate limiting). Let the page load:
  // the dashboard itself and every API still check the session.
  if (role === "unknown") return NextResponse.next();

  // The cookie is old or fake.
  if (role === null) return redirectToLogin(request);

  // A signed-in user opened another role's dashboard: send them to their own.
  const pathRole = getRoleForPath(request.nextUrl.pathname);
  if (pathRole !== null && pathRole !== role) {
    return NextResponse.redirect(new URL(DASHBOARD_HOME[role], request.url));
  }

  return NextResponse.next();
}

// Only dashboard pages are private. Public pages, /api and static files never run this code.
export const config = {
  matcher: ["/dashboard/:path*"],
};
