// REST item endpoint: GET / PATCH / DELETE /api/trips/:slug
//
// WHO USES THIS? Same audience as app/api/trips/route.ts: external clients only
// (mobile app, scripts, integrations, a future Nest.js service). The trip page
// itself reads the trip with findTripBySlug() on the server and edits go through
// Server Actions, so the UI never touches this file.
//
// HOW IT WORKS: the slug in the URL identifies the trip. GET reads from the
// cache; PATCH and DELETE first load a FRESH row (never the cached copy), write,
// then expire the cache tags so every reader sees the change.
//
// WHICH METHOD WHEN: GET = read, PATCH = change some fields, DELETE = remove.
// (There is no PUT: replacing the whole trip is not needed here.)
import type { NextRequest } from "next/server";
import { apiError, guard, invalidateTripCaches, jsonWithEtag, readJson, toTripDto, validationError } from "@/lib/api";
import { tripJsonSchema } from "@/lib/trip-schema";
import { deleteTrip, findTripBySlug, findTripBySlugFresh, updateTrip } from "@/lib/trips-repo";

// LEARN: `RouteContext<"/api/trips/[slug]">` is a global type helper that types
// `params` from the route string. In Next.js 16 `params` is a Promise.
type Ctx = RouteContext<"/api/trips/[slug]">;

const notFound = () => apiError(404, "not_found", "No trip with that slug.");

export const GET = guard(async (request: NextRequest, ctx: Ctx) => {
  const { slug } = await ctx.params;
  const trip = await findTripBySlug(slug); // cached: tagged "trips" and "trip:<slug>"
  if (!trip) return notFound();
  return jsonWithEtag(request, { data: toTripDto(trip) });
});

// PATCH = partial update: send only the fields you want to change.
export const PATCH = guard(async (request: NextRequest, ctx: Ctx) => {
  const { slug } = await ctx.params;
  const body = await readJson(request);
  if (!body.ok) return body.response;
  if (typeof body.data !== "object" || body.data === null || Array.isArray(body.data)) {
    return apiError(400, "invalid_body", "The body must be a JSON object.");
  }

  // Start from the FRESH row (not the cached one) so we never merge into stale data.
  const current = await findTripBySlugFresh(slug);
  if (!current) return notFound();

  // LEARN: instead of writing a second "partial" schema, merge the patch over the
  // existing trip and validate the RESULT with the normal schema. Every rule
  // (lengths, date order, unknown keys) then applies with no duplicated code.
  const merged = {
    name: current.name,
    destination: current.destination,
    startDate: current.startDate,
    endDate: current.endDate,
    notes: current.notes,
    subtitle: current.subtitle,
    mainText: current.mainText,
    countries: current.countries,
    tags: current.tags.map((tag) => tag.name),
    ...body.data,
  };
  const parsed = tripJsonSchema.safeParse(merged);
  if (!parsed.success) return validationError(parsed.error);

  await updateTrip(current.id, parsed.data);
  invalidateTripCaches(slug);

  const updated = await findTripBySlugFresh(slug);
  return updated ? Response.json({ data: toTripDto(updated) }) : notFound();
});

export const DELETE = guard(async (_request: NextRequest, ctx: Ctx) => {
  const { slug } = await ctx.params;
  const current = await findTripBySlugFresh(slug);
  if (!current) return notFound();

  await deleteTrip(current.id);
  invalidateTripCaches(slug);

  // LEARN: `204 No Content` = success with nothing to send. A body is not allowed.
  return new Response(null, { status: 204 });
});
