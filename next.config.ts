import type { NextConfig } from "next";

// The real Express server. Server-only (no NEXT_PUBLIC_ prefix), read at build time.
const API_PROXY_TARGET = (
  process.env.API_PROXY_TARGET ?? "http://localhost:5000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Browser calls /api/auth/* and /api/v1/* on the client's own domain, and
  // Next.js forwards them to the server. The browser then sees the auth cookies
  // as first-party cookies of the client site, so login works in every browser.
  async rewrites() {
    return [
      { source: "/api/auth/:path*", destination: `${API_PROXY_TARGET}/api/auth/:path*` },
      { source: "/api/v1/:path*", destination: `${API_PROXY_TARGET}/api/v1/:path*` },
      // The paths the assignment names without "/v1"; the server answers them the same way.
      { source: "/api/analytics/:path*", destination: `${API_PROXY_TARGET}/api/analytics/:path*` },
      { source: "/api/appointments/:path*", destination: `${API_PROXY_TARGET}/api/appointments/:path*` },
      { source: "/api/slots/:path*", destination: `${API_PROXY_TARGET}/api/slots/:path*` },
      { source: "/api/admin/:path*", destination: `${API_PROXY_TARGET}/api/admin/:path*` },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
