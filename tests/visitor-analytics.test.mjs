import assert from "node:assert/strict";
import test from "node:test";
import {
  dayKey, recentDays, visitorIp, visitorHash, dashboardAuthorized,
  recordVisit, visitorHistory,
} from "../src/lib/visitor-analytics.ts";

test("daily counts roll over at midnight in India across month and year boundaries", () => {
  assert.equal(dayKey(new Date("2026-12-31T18:29:59Z")), "2026-12-31");
  assert.equal(dayKey(new Date("2026-12-31T18:30:00Z")), "2027-01-01");
  const dates = recentDays(new Date("2027-01-01T18:29:59Z"));
  assert.equal(dates.length, 30);
  assert.equal(dates[0], "2027-01-01");
  assert.equal(dates[1], "2026-12-31");
  assert.equal(dates[29], "2026-12-03");
});

test("IP parsing rejects invalid addresses and normalizes IPv6 and IPv4-mapped addresses", () => {
  const original = process.env.VERCEL;
  process.env.VERCEL = "1";
  try {
    const parse = value => visitorIp(new Headers(value ? { "x-forwarded-for": value } : {}));
    assert.equal(parse(null), null);
    assert.equal(parse("invalid"), null);
    assert.equal(parse("192.0.2.1, 10.0.0.1"), "192.0.2.1");
    assert.equal(parse("2001:0DB8:0:0:0:0:0:1"), parse("2001:db8::1"));
    assert.equal(parse("::ffff:192.0.2.1"), parse("192.0.2.1"));
  } finally {
    if (original === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = original;
  }
});

test("hashes change each day and with the secret; dashboard rejects wrong credentials", () => {
  const hash = visitorHash("192.0.2.1", "2026-12-16", "secret");
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, visitorHash("192.0.2.1", "2026-12-17", "secret"));
  assert.notEqual(hash, visitorHash("192.0.2.1", "2026-12-16", "different"));
  const original = process.env.IPA_PASSWORD;
  process.env.IPA_PASSWORD = "test-password";
  const basic = value => `Basic ${Buffer.from(value).toString("base64")}`;
  try {
    assert.equal(dashboardAuthorized(null), false);
    assert.equal(dashboardAuthorized("Basic !!!"), false);
    assert.equal(dashboardAuthorized(basic("admin:wrong")), false);
    assert.equal(dashboardAuthorized(basic("guest:test-password")), false);
    assert.equal(dashboardAuthorized(basic("admin:test-password")), true);
    delete process.env.IPA_PASSWORD;
    assert.equal(dashboardAuthorized(basic("admin:test-password")), false);
  } finally {
    if (original === undefined) delete process.env.IPA_PASSWORD;
    else process.env.IPA_PASSWORD = original;
  }
});

test("Redis collection deduplicates concurrent visits, separates days, and surfaces failures", async () => {
  const previousFetch = globalThis.fetch;
  const names = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "IPA_HASH_SECRET"];
  const previous = names.map(name => process.env[name]);
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  process.env.IPA_HASH_SECRET = "test-secret";
  const sets = new Map();
  const expirations = new Map();
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://redis.example.test/multi-exec");
    const commands = JSON.parse(options.body);
    const results = commands.map(([command, key, value]) => {
      if (command === "SADD") {
        const set = sets.get(key) ?? new Set();
        const added = Number(!set.has(value));
        set.add(value);
        sets.set(key, set);
        return { result: added };
      }
      if (command === "EXPIRE") {
        expirations.set(key, value);
        return { result: 1 };
      }
      assert.equal(command, "SCARD");
      return { result: sets.get(key)?.size ?? 0 };
    });
    return Response.json(results);
  };
  try {
    const day = new Date("2026-12-16T12:00:00Z");
    await Promise.all(Array.from({ length: 10 }, () => recordVisit("192.0.2.1", day)));
    await recordVisit("192.0.2.2", day);
    await recordVisit("192.0.2.1", new Date("2026-12-15T12:00:00Z"));
    const history = await visitorHistory(day);
    assert.deepEqual(history.slice(0, 3), [
      { date: "2026-12-16", count: 2 },
      { date: "2026-12-15", count: 1 },
      { date: "2026-12-14", count: 0 },
    ]);
    assert.equal(expirations.get("bsides:ipa:2026-12-16"), 32 * 86400);
    assert.ok([...sets.values()].every(set => [...set].every(value => !value.includes("192.0.2"))));
    globalThis.fetch = async () => Response.json([{ error: "Unavailable" }]);
    await assert.rejects(recordVisit("192.0.2.1", day));
    globalThis.fetch = async () => new Response(null, { status: 503 });
    await assert.rejects(visitorHistory(day));
  } finally {
    globalThis.fetch = previousFetch;
    names.forEach((name, index) => {
      if (previous[index] === undefined) delete process.env[name];
      else process.env[name] = previous[index];
    });
  }
});
