# Plan: Next.js backend practice for Around the World

Based on the docs installed in the project (Next 16.5). Two things shape it:
- `cacheComponents: true` is on, so `"use cache"`, `cacheLife`, `cacheTag` and `updateTag` are the caching model. `unstable_cache` and route-segment `revalidate` are the legacy path.
- `middleware` is now `proxy.ts`.

JWT, OAuth and real authentication are out of scope: they will be built in Nest.js. Next.js only consumes a session (see Phase 6).

## Phase 1: Data layer and caching
- **`"use cache"` on repo reads.** Cache `listTrips` and `findTripBySlug`; use `cacheLife` profiles (trips: `hours`, stats: `days`).
- **`cacheTag` with `updateTag` / `revalidateTag`.** Tag by `trips` and `trip:<slug>`. `updateTag` in Server Actions for read-your-own-writes; `revalidateTag` for background refresh.
- **`revalidatePath`, `refresh`, `after`.** Use `after()` to log/audit writes without blocking the response.
- **`generateStaticParams` for `/trip/[...slug]`.** Partial Prerendering (static shell, dynamic holes); `connection()` to opt into request time.
- **`"use cache: remote"` and `"use cache: private"`.** Try on per-user parts later.

## Phase 2: Mutations and forms
- **Server Actions with validation.** Zod or hand-rolled, `useActionState`, `useFormStatus`, `useOptimistic` for instant list updates.
- **Full CRUD for trips.** Add image upload and editing of subtitle, main text and countries.
- **`redirect`, `notFound`, `permanentRedirect`** in actions and pages.
- **`serverActions` config.** Body size limits, allowed origins.

## Phase 3: Route Handlers (a real REST API)
- **`app/api/trips`**: GET (pagination, filtering, sorting, search), POST, and `[id]` with PATCH and DELETE.
- **Streaming.** CSV export of trips; an SSE endpoint such as `/api/stats/stream`.
- **Edge cases.** ETag and conditional requests, `NextRequest`/`NextResponse` helpers, cookies and headers.
- **One typed error shape** across all responses.
- **Webhook-style endpoint** with HMAC signature verification.
- **`ImageResponse`** for dynamic OG images per trip.

## Phase 4: The statistics feature
- **SQL aggregations in the repo.** Trips per year/month, total days travelled, countries visited, longest/shortest trips, top destinations, travel streak.
- **`/stats` page.** Suspense with per-widget streaming, `loading.tsx`, `"use cache"` with a stats tag.
- **Parallel Routes.** `@charts` and `@summary` slots with `default.tsx` fallbacks.
- **`/api/stats` endpoint** with query-param filters (year, country) via `useSearchParams`.
- **Materialized view or summary table.** Practice a migration and a refresh job.

## Phase 5: Routing and rendering features
- **Intercepting routes.** Open a trip as a modal over `/trips`; a direct visit renders the full page.
- **Route groups, `template.tsx`**, plus `error.tsx`, `global-error`, `not-found.tsx`, `loading.tsx` per segment.
- **Metadata API.** `generateMetadata`, `sitemap.ts`, `robots.ts`, web manifest.
- **`next/image`.** Remote patterns, quality, `generateImageMetadata`.
- **`next/font` and `next/script`.**
- **Draft Mode** to preview unpublished trips.
- **`redirects`, `rewrites`, `headers`** in `next.config`, plus security headers.

## Phase 6: `proxy.ts` and the auth boundary
- **`proxy.ts` for cross-cutting concerns.** Request IDs, locale and A/B cookies, simple rate limiting, redirects for protected paths.
- **`forbidden()`, `unauthorized()`, `authInterrupts`** with `forbidden.tsx` and `unauthorized.tsx` pages.
- **A thin `getSession()` in `lib/auth.ts`.** For now returns a fake user from a cookie; later verifies the Nest-issued JWT. This is the one function to swap.
- **Data access layer.** Authorise inside the DAL (see `guides/authentication-with-cache-components.md`), not only in the proxy.
- **Per-user data.** Add `user_id` to trips; `"use cache: private"` for per-user reads.
- **Calling Nest from Next.** Server-side `fetch` with caching options and tags, a typed client, tokens in `httpOnly` cookies via `cookies()`.

## Phase 7: Operations and quality
- **`instrumentation.ts` and `instrumentation-client.ts`.** OpenTelemetry traces, web vitals via `useReportWebVitals`.
- **Structured logging** with request IDs from the proxy.
- **Env validation at boot** with `@neon/env`.
- **Tests.** Route handlers and Server Actions with Vitest and Playwright.
- **Next.js DevTools MCP** (`guides/mcp.md`).
- **Deployment.** `output: "standalone"` with Docker; a Neon branch per preview deploy using `neon.ts`.

## Suggested order
1. Phase 4 together with Phase 1 (test data exists; stats give caching a purpose).
2. Phase 2, then Phase 3.
3. Phase 5.
4. Phase 6, just before Nest.js, so the handoff point is clean.
5. Phase 7 throughout.

## Open questions
- Start with Phases 1 and 4 (caching and statistics)? Recommended.
- Add per-user ownership (`user_id`) now, or keep trips global until Nest.js exists?
