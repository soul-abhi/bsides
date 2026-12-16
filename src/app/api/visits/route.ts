import { analyticsConfigured, recordVisit, visitorIp } from "@/lib/visitor-analytics";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  // Next's internal request URL can use a different hostname from the public
  // request. Vercel supplies the external host and protocol in these headers.
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const protocol = request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
  if (fetchSite === "cross-site" || (origin && origin !== `${protocol}://${host}`)) {
    return new Response(null, { status: 403, headers });
  }
  // Preview deployments and local development must not pollute live totals.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return new Response(null, { status: 204, headers });
  }
  if (!analyticsConfigured()) return new Response(null, { status: 503, headers });
  const ip = visitorIp(request.headers);
  if (!ip) return new Response(null, { status: 204, headers });
  try {
    await recordVisit(ip);
    return new Response(null, { status: 204, headers });
  } catch {
    console.error("Visitor analytics: storage unavailable");
    return new Response(null, { status: 503, headers });
  }
}
