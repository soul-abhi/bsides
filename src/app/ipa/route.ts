import { analyticsConfigured, dashboardAuthorized, TIME_ZONE, visitorHistory } from "@/lib/visitor-analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
};

function page(content: string, status = 200) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Visitor counts · BSides Delhi</title><style>
    :root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f7f6f3;color:#2f3437;font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}main{max-width:800px;margin:auto;padding:72px 24px}header{display:flex;justify-content:space-between;gap:24px;align-items:center;border-bottom:1px solid #eaeaea;padding-bottom:24px}.label,th{font:12px/1.5 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.08em}h1{font:clamp(36px,7vw,58px)/1.1 Georgia,serif;letter-spacing:-.03em;margin:28px 0 16px}p{color:#64635f}a{color:inherit;text-underline-offset:4px}a:focus-visible{outline:2px solid #2f3437;outline-offset:5px}.today{background:#fff;border:1px solid #eaeaea;border-radius:8px;margin:32px 0;padding:28px}.number{display:block;font:clamp(64px,14vw,96px)/1.2 Georgia,serif;font-variant-numeric:tabular-nums}.today p{margin-bottom:0}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:14px 4px;border-bottom:1px solid #eaeaea}th:last-child,td:last-child{text-align:right}caption{text-align:left;font:28px Georgia,serif;padding:16px 0}footer{margin-top:32px;font-size:14px}@media(max-width:480px){main{padding:36px 20px}header{align-items:flex-start}}
  </style></head><body><main><header><span class="label">BSides Delhi / Private analytics</span><a href="/ipa">Refresh</a></header>${content}<footer><p>Days follow India time (${TIME_ZONE}). Counts represent unique IPs, not individual people. Shared networks, VPNs and bots can affect totals. JavaScript is required to record a visit.</p><a href="/">Back to website</a></footer></main></body></html>`, { status, headers });
}

export async function GET(request: Request) {
  // Fail closed: missing configuration must never expose the dashboard.
  if (!process.env.IPA_PASSWORD) return page("<h1>Analytics setup required</h1><p>Configure the dashboard password in your hosting environment.</p>", 503);
  if (!dashboardAuthorized(request.headers.get("authorization"))) {
    return new Response("Sign in to view visitor counts. Username: admin.", {
      status: 401,
      headers: { ...headers, "Content-Type": "text/plain; charset=utf-8", "WWW-Authenticate": 'Basic realm="BSides visitor analytics", charset="UTF-8"' },
    });
  }
  if (!analyticsConfigured()) return page("<h1>Connect visitor storage</h1><p>Add the Redis credentials and hashing secret listed in IPA.md, then redeploy.</p>", 503);
  try {
    const history = await visitorHistory();
    const rows = history.map(({ date, count }) => `<tr><td><time datetime="${date}">${date}</time></td><td>${count.toLocaleString("en-IN")}</td></tr>`).join("");
    return page(`<h1>Visitor counts</h1><p>A daily view of the networks visiting your website.</p><section class="today" aria-label="Today's unique IP count"><span class="label">Today · ${history[0].date} · IST</span><strong class="number">${history[0].count.toLocaleString("en-IN")}</strong><p>Unique IP addresses</p></section><table><caption>Last 30 days</caption><thead><tr><th scope="col">Date (IST)</th><th scope="col">Unique IPs</th></tr></thead><tbody>${rows}</tbody></table>`);
  } catch {
    console.error("Visitor analytics: dashboard storage unavailable");
    return page("<h1>Counts unavailable</h1><p>Visitor storage could not be reached. Try refreshing shortly.</p>", 503);
  }
}
