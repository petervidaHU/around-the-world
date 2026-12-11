// REST collection endpoint: GET /api/trips (list) and POST /api/trips (create).
//
// ---------------------------------------------------------------------------
// WHO USES THIS?  Nobody inside this app. The pages never call it:
//   - reading: Server Components query the database directly (listTrips()), so
//     no HTTP request is needed when the code already runs on the server;
//   - writing: forms call Server Actions (app/trips/actions.ts).
// It exists for clients OUTSIDE the React UI, which cannot call a Server Action
// (those are private, encrypted, UI-bound endpoints with no stable contract):
//   - a mobile app, a script, `curl`, an integration, another service;
//   - later, the Nest.js backend or a third-party app that needs a public API.
// SHOULD YOU KEEP IT? Only if such a client exists. It is the redundant part of
// Phase 3 (it repeats the validation and cache invalidation the Server Actions
// already do) and is kept here as a learning reference. When Nest.js owns the
// data, these CRUD handlers are the first candidates to delete.
//
// HOW IT WORKS (request -> response):
//   1. parse + validate the query string / JSON body with zod (lib/trip-query.ts,
//      lib/trip-schema.ts); invalid input -> 400 in the shared error shape;
//   2. read through the cached repository functions (lib/trips-repo.ts) or write
//      through the same repository the Server Actions use;
//   3. after a write, expire the cache tags (lib/api.ts invalidateTripCaches) so
//      the pages and the API both show the change immediately;
//   4. answer with a DTO (lib/api.ts toTripDto), the public shape, not DB rows.
// ---------------------------------------------------------------------------
//
// LEARN: a `route.ts` file exports one async function per HTTP method. Anything
// you don't export answers `405 Method Not Allowed` automatically, `HEAD` is
// derived from `GET`, and `OPTIONS` is answered for you.
import type { NextRequest } from "next/server";
import { apiError, guard, invalidateTripCaches, jsonWithEtag, readJson, toTripDto, validationError } from "@/lib/api";
import { tripJsonSchema } from "@/lib/trip-schema";
import { parseTripQuery } from "@/lib/trip-query";
import { findTripBySlugFresh, insertTrip, searchTrips } from "@/lib/trips-repo";

// NOTE: no authentication yet: add it here (and in the other handlers) in Phase 6.

// LEARN: `NextRequest` extends the Web `Request` with helpers such as `nextUrl`
// (a parsed URL with `searchParams`) and `cookies`. Touching the request makes
// this handler DYNAMIC: it runs on every request instead of being prerendered
// at build time, which is what we want for a filterable list.
export const GET = guard(async (request: NextRequest) => {
  const parsed = parseTripQuery(request.nextUrl.searchParams);
  if (!parsed.success) return validationError(parsed.error, "Invalid query parameters.");
  const query = parsed.data;

  // LEARN: `searchTrips` is a "use cache" function, so repeated identical queries
  // are answered from the cache. `use cache` cannot sit directly in a handler
  // body; it must live in a helper like this one.
  const { items, total } = await searchTrips(query);
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));

  // LEARN: pagination links in a standard `Link` header (RFC 8288), so clients can
  // follow `rel="next"` without building URLs themselves.
  const link = (page: number, rel: string) => {
    const url = new URL(request.nextUrl);
    url.searchParams.set("page", String(page));
    return `<${url.pathname}${url.search}>; rel="${rel}"`;
  };
  const links = [link(1, "first"), link(totalPages, "last")];
  if (query.page > 1) links.push(link(query.page - 1, "prev"));
  if (query.page < totalPages) links.push(link(query.page + 1, "next"));

  return jsonWithEtag(
    request,
    { data: items.map(toTripDto), meta: { page: query.page, pageSize: query.pageSize, total, totalPages } },
    { headers: { Link: links.join(", ") } },
  );
});

export const POST = guard(async (request: NextRequest) => {
  const body = await readJson(request);
  if (!body.ok) return body.response;

  // LEARN: NEVER trust a request body. `safeParse` returns a result instead of
  // throwing, so we can turn failures into a 400 with per-field messages.
  const parsed = tripJsonSchema.safeParse(body.data);
  if (!parsed.success) return validationError(parsed.error);

  const slug = await insertTrip(parsed.data);
  invalidateTripCaches(slug);

  const trip = await findTripBySlugFresh(slug);
  if (!trip) return apiError(500, "internal_error", "The trip was created but could not be read back.");

  // LEARN: a successful create answers `201 Created`, includes a `Location`
  // header pointing at the new resource, and returns the resource itself.
  return Response.json({ data: toTripDto(trip) }, { status: 201, headers: { Location: `/api/trips/${slug}` } });
});
