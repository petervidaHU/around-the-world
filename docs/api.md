# Trips API (Phase 3)

All endpoints live under `/api`. Errors always look like:

```json
{ "error": { "code": "validation_failed", "message": "The request is invalid.", "details": { "name": ["Name is required."] } } }
```

No authentication yet (Phase 6).

## Who should use these endpoints?

The app's own pages use **none of the CRUD routes**. Inside the app, Server Components read the
database directly and forms use Server Actions (`app/trips/actions.ts`). Route Handlers are for
callers that are *not* your React UI, because a Server Action is a private, encrypted endpoint
that only your own pages can call.

| Endpoint | Real caller | Keep long term? |
|---|---|---|
| `GET/POST /api/trips`, `GET/PATCH/DELETE /api/trips/:slug` | External clients: mobile app, scripts, integrations, a future Nest.js service | Only if such a client exists. Duplicates the Server Actions; first to delete once Nest.js owns the data |
| `GET /api/trips/export` | A person clicking a download link, spreadsheet tools, backups | Yes: an action cannot send a file download |
| `GET /api/trips/stream` | Browser `EventSource` for live updates (not wired to a page yet) | Yes, if you add live updates |
| `POST /api/webhooks/trips` | Another server (booking service, Zapier, n8n) | Yes: a third party can never call a Server Action |
| `GET /api/trips/:slug/og` | Chat apps and social crawlers, via the page's `og:image` tag | Yes: crawlers can only load URLs |
| `GET /api/trip-images/:id` | The browser, through `<img src>` on trip pages | Yes: an `<img>` tag can only load a URL |
| `GET /api/stats` | Outside consumers: widgets, BI tools, scripts. The stats page uses the same functions directly | Only if such a consumer exists |
| `POST /api/stats/refresh` | A scheduler (cron), or you after a manual SQL import | Yes, if the data can change outside the app |

Rule of thumb: **UI -> Server Components + Server Actions. Anything that needs a URL someone else
fetches (files, images, streams, webhooks, public API) -> Route Handler.**

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/trips` | List with filtering, search, sorting, pagination |
| POST | `/api/trips` | Create a trip (`201` + `Location` header) |
| GET | `/api/trips/:slug` | One trip |
| PATCH | `/api/trips/:slug` | Partial update (send only changed fields) |
| DELETE | `/api/trips/:slug` | Delete (`204`) |
| GET | `/api/trips/export` | CSV download, streamed; same filters as the list |
| GET | `/api/trips/stream` | Server-Sent Events: pushes a message when trips change |
| GET | `/api/trips/:slug/og` | 1200x630 PNG social card |
| POST | `/api/webhooks/trips` | Signed webhook that creates a trip |
| GET | `/api/trip-images/:id` | Uploaded image bytes |
| GET | `/api/stats` | Statistics as JSON; filters `?year=2024&country=Italy` (`400` on bad values) |
| POST | `/api/stats/refresh` | Rebuild the `stats_yearly` view + expire cached stats. Needs `Authorization: Bearer $CRON_SECRET` |

## List query parameters

| Param | Meaning | Default |
|---|---|---|
| `q` | Case-insensitive search in name, destination, notes, story | - |
| `tag` | Tag slug, e.g. `hiking` | - |
| `country` | Country name (case-insensitive) | - |
| `year` | Trips overlapping that year | - |
| `sort` | `startDate`, `endDate`, `name`, `destination`, `createdAt` | `startDate` |
| `order` | `asc` / `desc` | `desc` |
| `page`, `pageSize` | Pagination (`pageSize` max 100) | `1`, `20` |

The response has `data` and `meta` (`page`, `pageSize`, `total`, `totalPages`), a
`Link` header with `first`/`prev`/`next`/`last`, and an `ETag`. Send it back as
`If-None-Match` to get `304 Not Modified`.

## Examples

```bash
curl 'localhost:3000/api/trips?tag=hiking&year=2024&sort=name&order=asc'

curl -X POST localhost:3000/api/trips -H 'Content-Type: application/json' \
  -d '{"name":"Lisbon","destination":"Portugal","startDate":"2027-05-01","endDate":"2027-05-04","countries":["Portugal"],"tags":["city break"]}'

curl -X PATCH localhost:3000/api/trips/<slug> -H 'Content-Type: application/json' -d '{"notes":"Updated"}'

curl -OJ 'localhost:3000/api/trips/export?tag=hiking'   # saves trips.csv
curl -N localhost:3000/api/trips/stream                  # Ctrl+C to stop
```

## Webhook

Set `WEBHOOK_SECRET` (32+ random characters). Sign `"<timestamp>.<raw body>"` with
HMAC-SHA256 and send:

```bash
BODY='{"type":"trip.created","data":{"name":"From a webhook"}}'
TS=$(date +%s)
SIG="sha256=$(printf '%s.%s' "$TS" "$BODY" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -hex | sed 's/^.* //')"
curl -X POST localhost:3000/api/webhooks/trips \
  -H "X-Timestamp: $TS" -H "X-Signature-256: $SIG" -d "$BODY"
```

Requests older than 5 minutes, with a wrong signature, or with no secret configured
on the server are rejected (`401`, `401`, `503`).

## Where things live

- `app/api/**/route.ts`: the handlers (each has `LEARN:` comments)
- `lib/api.ts`: error shape, `guard`, ETag helper, DTO, cache invalidation
- `lib/trip-query.ts`: query-string schema; `lib/trip-schema.ts`: JSON body schema
- `lib/webhook.ts`: HMAC signing and verification

## Statistics (Phase 4)

- Page: `/stats`, built from two parallel-route slots (`app/stats/@summary`, `app/stats/@charts`)
  that stream and fail independently. Filters live in the URL: `/stats?year=2024&country=Italy`.
- Definitions: a *completed* trip has a start date and its last day is today or earlier; duration is
  end - start + 1 days (no end date = 1 day); a trip counts in the year/month it started.
- Data: live SQL aggregates in `lib/stats-repo.ts`, plus the `stats_yearly` **materialized view**
  (db/schema.sql) for the yearly chart. The app refreshes the view after every trip write;
  `npm run db:refresh-stats` or `POST /api/stats/refresh` do it on demand.
- Env: `CRON_SECRET` (32+ random characters) enables the refresh endpoint; without it, `503`.

```bash
curl 'localhost:3000/api/stats?year=2024'
curl -X POST -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/stats/refresh
```
