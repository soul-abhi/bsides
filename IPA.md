# Daily visitor counts

Open `/ipa` in a browser. Sign in with username **admin** and the password you
configured below. The page shows today's unique IP count and the last 30 days,
using **Asia/Kolkata (IST)**. Refresh to update the counts.

## Vercel setup

1. Create or connect an Upstash Redis database (for example, through Vercel's
   Marketplace). Use a separate database for this website.
2. Set these server-only environment variables in Vercel's **Production** environment:

   | Variable | Value |
   | --- | --- |
   | `UPSTASH_REDIS_REST_URL` | Database HTTPS REST URL |
   | `UPSTASH_REDIS_REST_TOKEN` | Database read/write REST token |
   | `IPA_HASH_SECRET` | A random secret, at least 32 characters |
   | `IPA_PASSWORD` | A different strong password for `/ipa` |

   Generate each secret separately with `openssl rand -hex 32`. Never prefix
   these variable names with `NEXT_PUBLIC_` or commit their values.
3. Redeploy. Visit the public website, then open `/ipa` and sign in. One network
   should add one unique IP for today, even after repeated reloads.

The database and credentials must be configured before live counting works.
Old traffic cannot be reconstructed. Changing the hashing secret mid-day can
count returning IPs again that day. Use HTTPS for the password-protected page.

## Behavior and limits

- Public pages send a background POST to `/api/visits`. `/ipa` is a browser page,
  not a JSON API, and does not record visits. The public pages stay static.
- The server uses Vercel's sanitized `x-forwarded-for`, validates and normalizes
  the IP, then stores only a date-specific HMAC hash in a Redis set. Atomic set
  insertion deduplicates simultaneous requests and different server instances.
- Daily sets expire after 32 days of inactivity; the page displays 30 days.
  Counts from before tracking was enabled appear as zero.
- No tracking cookies, raw IP records, geolocation lookup, or third-party browser
  scripts are added. Requests with disabled JavaScript or blocked tracking are
  absent. No advanced bot filtering is provided. A shared IP counts once; a
  changing IP can count more than once. The sum of daily counts is not a count
  of unique people across the whole month.
- Preview deployments skip tracking. Missing storage or a storage outage never
  prevents the public pages from loading. The dashboard reports unavailable
  storage rather than showing misleading zero counts.
- IP extraction is enabled for Vercel in production. Other hosts need an explicit
  trusted proxy configuration before enabling it. A CDN in front of Vercel may
  cause Vercel to see the CDN's IP instead of the visitor's IP.

For local testing, set the variables in an ignored `.env.local` with a separate
test database, leave `VERCEL_ENV` unset, and run `npm run dev`. Local browser
visits may have no forwarded IP; test collection with:

```sh
curl -i -X POST http://localhost:3000/api/visits -H 'x-forwarded-for: 192.0.2.1'
```

References: [Vercel request headers](https://vercel.com/docs/headers/request-headers)
and [Upstash REST API](https://upstash.com/docs/redis/features/restapi).
