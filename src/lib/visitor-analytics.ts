import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

export const TIME_ZONE = "Asia/Kolkata";
export const HISTORY_DAYS = 30;
const RETENTION_SECONDS = 32 * 24 * 60 * 60;

export function analyticsConfigured() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN && process.env.IPA_HASH_SECRET);
}

export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
}

export function recentDays(now = new Date()) {
  // Use calendar dates, independent of the server's local timezone.
  const today = new Date(`${dayKey(now)}T12:00:00Z`);
  return Array.from({ length: HISTORY_DAYS }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - index);
    return date.toISOString().slice(0, 10);
  });
}

export function visitorIp(headers: Headers) {
  // Vercel overwrites this header at its edge. Do not trust arbitrary proxy
  // headers on other hosts without configuring a trusted reverse proxy.
  if (process.env.VERCEL !== "1" && process.env.NODE_ENV === "production") return null;
  const value = headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (!value || !isIP(value)) return null;
  if (isIP(value) === 4) return value;
  // URL canonicalization collapses equivalent IPv6 spellings.
  const canonical = new URL(`http://[${value}]/`).hostname.slice(1, -1);
  if (canonical.startsWith("::ffff:")) {
    const parts = canonical.slice(7).split(":");
    if (parts.length === 2) {
      const number = parseInt(parts[0], 16) * 65536 + parseInt(parts[1], 16);
      return [24, 16, 8, 0].map(shift => (number >>> shift) & 255).join(".");
    }
  }
  return canonical;
}

export function visitorHash(ip: string, day: string, secret: string) {
  return createHmac("sha256", secret).update(`${day}:${ip}`).digest("hex");
}

export function dashboardAuthorized(header: string | null) {
  const password = process.env.IPA_PASSWORD;
  if (!password || !header?.startsWith("Basic ")) return false;
  const credentials = Buffer.from(header.slice(6), "base64").toString("utf8");
  const expected = Buffer.from(`admin:${password}`);
  const actual = Buffer.from(credentials);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function redis(commands: (string | number)[][]) {
  const response = await fetch(`${process.env.UPSTASH_REDIS_REST_URL!.replace(/\/$/, "")}/multi-exec`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Visitor storage unavailable");
  const results: { result?: unknown; error?: string }[] = await response.json();
  if (!Array.isArray(results) || results.length !== commands.length || results.some(result => result.error || typeof result.result !== "number")) {
    throw new Error("Invalid visitor storage response");
  }
  return results.map(result => result.result as number);
}

export async function recordVisit(ip: string, now = new Date()) {
  const day = dayKey(now);
  const key = `bsides:ipa:${day}`;
  const hash = visitorHash(ip, day, process.env.IPA_HASH_SECRET!);
  // SADD is atomic: simultaneous visits from the same IP count exactly once.
  await redis([
    ["SADD", key, hash],
    ["EXPIRE", key, RETENTION_SECONDS],
  ]);
}

export async function visitorHistory(now = new Date()) {
  const days = recentDays(now);
  const counts = await redis(days.map(day => ["SCARD", `bsides:ipa:${day}`]));
  return days.map((date, index) => ({ date, count: counts[index] }));
}
