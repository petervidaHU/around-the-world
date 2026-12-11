# Learning plan: popular Next.js packages, applied to this project

Goal: learn each package by using it for a real job in *this* app (trips, tags, statistics,
Server Actions, Route Handlers), not by following a toy tutorial. For every package this plan says
what it would do here, where it overlaps with something we already have, and whether it is worth it.

Versions checked on 2026-12-11 against this project (Next 16.5, React 19.3, Node 22.14, Neon Postgres).

## At a glance

| Package | Job in this project | Already have | Verdict |
|---|---|---|---|
| **zod** | Env validation, parse DB rows, share schemas with forms | Used for forms, API bodies, query strings, filters | Extend (small) |
| **vitest** | Unit-test pure logic (schemas, stats maths, CSV, HMAC) | Nothing | **Do first** |
| **@playwright/test** | E2E tests for forms, optimistic UI, filters, parallel routes | Nothing; several features are verified only by `curl` | **Do first** |
| **pino** | Structured logs instead of `console.*` | `console.error` / `console.info` audit lines | Do (small) |
| **react-hook-form** | A client-side form with field arrays, to compare with `useActionState` | `useActionState` + `FormData` forms | Do, as a deliberate comparison |
| **@tanstack/react-query** | Infinite-scroll explorer fed by `/api/trips`; live stats from SSE | Server Components read the DB directly | Do, for one specific page |
| **zustand** | UI preferences (table density, sidebar, recently viewed) | Filters live in the URL, data on the server | Do, only for preferences |
| **@sentry/nextjs** | Production error tracking | `error.tsx` files, `guard()` in the API | Do before any real deploy |
| **prisma** (or drizzle) | Replace the hand-written SQL repos | `lib/*-repo.ts` with raw `pg` | Spike on a branch, after tests |
| **better-auth** | Login / sessions | Nothing yet (Phase 6) | Overlaps with Nest.js: see below |

## Caveats found while investigating

1. **Server Components already do most of what React Query does.** Reading, caching (`"use cache"`),
   refreshing (`updateTag`) and streaming are built in. Using React Query on the trips table would add
   a second cache next to Next's cache and make both harder to reason about. It earns its place only
   for *client-driven* data: infinite scroll, polling/live updates, typeahead.
2. **Vitest cannot render `async` Server Components** (the Next.js docs say so; most of our pages are
   exactly that). So: Vitest for pure functions and small synchronous components, Playwright for pages.
3. **Prisma's CLI `latest` tag is currently an 8.0 release candidate that needs Node >= 22.18**; we run
   22.14. Pin `prisma@7.x` (matching `@prisma/client` 7.10) or upgrade Node first. Also: Prisma cannot
   model our `stats_yearly` materialized view or `REFRESH ... CONCURRENTLY`; those stay as raw SQL.
4. **better-auth vs Nest.js.** You plan to build JWT/OAuth in Nest.js. Learning better-auth fully would
   duplicate that. See the three options under "better-auth" below.
5. **Playwright writes data.** E2E tests create/edit/delete trips. They must never run against the
   main Neon branch that holds your sample data: use a Neon branch (`neon.ts` already has branch
   policy) or a separate database, and reset it per run.
6. **Zustand and URL state fight each other if mixed.** We deliberately keep filters in the URL
   (shareable, server-readable). Zustand is for things that are *not* worth a URL.

## Package by package

### zod: extend what we have
- `lib/env.ts`: parse `process.env` once at startup (`DATABASE_URL`, `WEBHOOK_SECRET`, `CRON_SECRET`,
  `SITE_URL`) and fail fast with a readable message; replace the scattered `process.env.X` reads.
- Validate rows coming *out* of Postgres (`TripRow`) so a schema drift becomes a clear error, not a `undefined`.
- Export one schema and use it in the form (client), the Server Action and the API: this is what the
  react-hook-form step needs (`zodResolver`).
- Learn: `z.infer`, `transform` + `pipe`, `strictObject`, `refine` paths, coercion, branded types.

### vitest: unit tests (start here)
Setup per the Next.js guide (`guides/testing/vitest.md`): `vitest`, `vite-tsconfig-paths`, a node
environment for logic (jsdom only for component tests). Targets, all pure and already written:
- `lib/trip-schema.ts`: tag dedupe, date order, country limits, `strictObject` rejecting unknown keys.
- `lib/stats.ts` `longestStreak`; `niceMax` axis maths; the CSV `cell()` escaping + formula-injection guard.
- `lib/webhook.ts`: valid signature, tampered body, stale timestamp, length mismatch.
- `lib/trip-query.ts`: coercion, defaults, bad sort field; `escapeLike`.
- Learn: mocking (`vi.mock("server-only")`, fake timers for the webhook window), table-driven tests,
  coverage reports, watch mode. Add `npm test` and run it in CI later.

### @playwright/test: end-to-end tests (start here)
Chromium is already cached on this machine. This closes the gap we keep reporting ("not tested in a
browser"). Config: `webServer` runs `npm run build && npm start` (production mode: Cache Components
behave differently in dev) against a **Neon branch**. First specs:
1. Trips: add a trip with a tag and an image, edit it (optimistic row), delete it (row disappears).
2. Validation: end date before start date shows the field error and keeps the typed values.
3. Tags: create / rename / delete; filter `/trips?tag=hiking` and compare counts.
4. Stats: change the year filter, assert tiles and the muted bars; one slot failing shows only its `error.tsx`.
5. Detail page: unknown slug shows not-found; `/trip/a/b` ends up on `/trip/a`.
6. Later: intercepting-route modal (Phase 5), login flow (Phase 6).
- Learn: locators and auto-waiting, fixtures, per-test data setup/teardown, traces (`--trace on`),
  visual snapshots, running in CI, accessibility checks with `@axe-core/playwright`.

### pino: structured logging
- `lib/logger.ts` (server-only): JSON in production, `pino-pretty` in dev, level from `LOG_LEVEL`.
  Next.js already externalizes `pino` (it is in the default `serverExternalPackages` list), so no config.
- Replace `console.*` in `guard()`, the Server Actions' `after()` audit lines, the webhook rejections.
- Log objects, not strings: `logger.info({ event: "trip.created", slug }, "trip created")`.
- `redact: ["req.headers.authorization", "*.secret"]` so tokens never reach logs.
- Child loggers carrying a `requestId` (created in `proxy.ts` in Phase 6, read in handlers).
- Learn: log levels, redaction, serializers for errors, why JSON logs matter (search/alerting).

### react-hook-form: one form built the other way
Keep the current `useActionState` form as the baseline and build **a second form** at `/trips/new`
(the page that Phase 5's intercepting route shows as a modal):
- `useForm` + `zodResolver(tripSchema)` for instant client validation; `useFieldArray` for countries
  and tags as chips; `watch` to preview the slug; `isSubmitting` / `isDirty`.
- On submit it calls the same Server Action and maps server `fieldErrors` back with `setError`.
- Compare honestly: RHF gives richer client UX but needs JavaScript (no progressive enhancement);
  `useActionState` works before hydration. Write the trade-off down in the code comments.

### @tanstack/react-query: client data, only where it fits
Build `/trips/explore`, a Client Component page that is a real consumer of our API:
- `useInfiniteQuery` over `GET /api/trips?page=` (we already return `Link` headers, `ETag` and `meta`).
- Filters from the URL (`?tag=&q=`), debounced search box, `keepPreviousData`/`placeholderData`.
- A `useMutation` with optimistic update calling `PATCH /api/trips/:slug`, with rollback on error.
- Live stats badge: an `EventSource` on `/api/trips/stream` that calls `queryClient.invalidateQueries`.
- Learn: query keys, `staleTime` vs `gcTime`, background refetch, `QueryClientProvider` per request in
  the App Router, prefetch on the server + `HydrationBoundary` (the bridge between Server Components
  and React Query). Rule to write in the page's comments: "if a Server Component could do it, it should."
- Side effect: the CRUD API finally has a real UI consumer.

### zustand: preferences, not data
- `useViewPrefs` store: compact/comfortable table density, sidebar collapsed, last-used stats filters,
  recently viewed trips (a few slugs). Use the `persist` middleware (localStorage).
- Learn the App Router pitfalls: stores are client-only, `persist` causes hydration mismatches unless
  you wait for rehydration, a module-level store is shared between requests on the server (create the
  store per provider), `useShallow` selectors to avoid re-renders.
- Write a small "where does this state live?" table in the code: server/DB -> URL -> component state
  -> Zustand, and use it to justify each piece.

### @sentry/nextjs: errors in production
Needs a Sentry account and a DSN (free tier is enough); with no DSN it should be a no-op.
- `instrumentation.ts` + `onRequestError` to capture server errors; `global-error.tsx` for the client;
  call `Sentry.captureException` in `guard()`'s catch (after `unstable_rethrow`) and the Server Actions.
- Source maps upload at build, release tagging, the tunnel route (ad-blockers), sampling rates.
- Privacy: this is personal data. Turn off default PII, scrub trip notes, set `sendDefaultPii: false`.
- Learn: breadcrumbs, user/context tags, performance traces; how it relates to pino (logs = what
  happened, Sentry = what broke and who is affected) and to the OpenTelemetry guide in Phase 7.

### prisma or drizzle: swap the data layer (spike on a branch)
Why after the tests: with Vitest + Playwright in place, replacing `lib/*-repo.ts` is *verifiable*.
- Branch the code and the database (Neon branch). Introspect the existing schema (`prisma db pull`
  or `drizzle-kit pull`); do not hand-recreate it.
- Port in this order: tags (simplest) -> trips list/detail -> transactional writes -> stats.
  `"use cache"` functions keep their shape; only the bodies change. Keep the matview/`REFRESH` as raw SQL.
- Compare on the same query: our dynamic `queryTrips` (filters, ILIKE, EXISTS, pagination) in raw SQL
  vs Prisma `findMany` vs Drizzle's builder. Note what became easier and what got harder.
- Replace `db/schema.sql` + `npm run db:setup` with the tool's migrations; learn `migrate dev` vs `deploy`.
- Recommendation: **Drizzle** if you want to stay close to SQL (our queries are SQL-heavy), **Prisma**
  for the best DX and generated types. Whichever you pick should match what Nest.js will use later,
  so check that before committing.

### better-auth: three options (decide before Phase 6)
- **A. Skip it.** Phase 6 keeps the fake `getSession()` cookie; Nest.js issues real JWTs later. Zero overlap.
- **B. Sandbox it.** Build login/registration with better-auth in a throwaway branch purely to learn
  sessions, OAuth providers and organizations, then compare with what you build in Nest.js.
- **C. Use it as the Phase 6 stand-in.** Email+password only, behind the same `getSession()` function,
  so swapping to Nest's JWT later is one file. Note that Neon Auth is a managed better-auth
  (`neon.ts` currently has `auth: false`), an alternative if you want no auth code at all.
- Recommendation: **B or C**, not a full build. Whatever you pick, authorization still belongs in the
  data access layer (see the Next.js `authentication-with-cache-components` guide).

## Suggested order

| Step | What | Why here |
|---|---|---|
| 0 | zod `env.ts` + **Vitest** + **Playwright** (Neon test branch) | Safety net before refactoring; cheap; fixes "untested in browser" |
| 1 | Prisma/Drizzle spike on a branch (optional) | Tests make the swap safe; decides Phase 6's `user_id` migrations |
| 2 | **Phase 5** (routing/rendering) + react-hook-form `/trips/new` | The modal route is the natural home of the second form |
| 3 | React Query + Zustand `/trips/explore` | Gives the API a consumer; teaches state boundaries |
| 4 | pino, then Sentry | Needs request IDs from `proxy.ts`; do right before auth |
| 5 | **Phase 6** (+ better-auth option B/C) | Auth with tests already guarding the flows |
| 6 | **Phase 7** (OpenTelemetry, Docker, preview branches) | Reuses the logger and Sentry |

## Decisions needed from you
1. Prisma or Drizzle (or neither)? Check what you intend to use in Nest.js first.
2. better-auth: skip (A), sandbox (B), or stand-in (C)?
3. OK to create a Neon branch for E2E tests, and a Sentry account when we reach that step?
4. Keep the current `useActionState` form as the baseline when adding react-hook-form? (Recommended: yes.)
