import { NextResponse } from "next/server";

// CORS for the /api/* routes.
//
// The Asset Dashboard UI now runs natively inside the customer portal (a
// different origin), and calls these JSON endpoints directly — the same way the
// portal already talks to api.kustodian.life. Same-origin usage (the standalone
// dashboard, the IFSC SEO pages) is unaffected. No cookies/credentials are used
// (auth is by request body), so a wildcard origin is safe here.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

export function middleware(request) {
  // Preflight — answer immediately with the allow headers.
  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: CORS });
  }
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: "/api/:path*" };
