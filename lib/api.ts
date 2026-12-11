import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
// LEARN: `revalidateTag` is the Route-Handler-friendly invalidation call.
// (`updateTag`, used by our Server Actions, only works inside Server Actions.)
import { revalidateTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { TAGS_TAG } from "./tags-repo";
import type { Trip, TripImage } from "./trips";
import { TRIPS_TAG, tripTag } from "./trips-repo";

// ---------------------------------------------------------------------------
// ONE error shape for the whole API
// ---------------------------------------------------------------------------
// LEARN: clients should never have to guess how a failure looks. Every error
// response is `{ "error": { "code", "message", "details"? } }` with a stable,
// machine-readable `code` and the right HTTP status.
export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[] | undefined>; // field name -> messages
  };
};

export function apiError(
  status: number,
  code: string,
  message: string,
  details?: ApiErrorBody["error"]["details"],
  headers?: HeadersInit,
): Response {
  const body: ApiErrorBody = { error: { code, message, ...(details ? { details } : {}) } };
  return Response.json(body, { status, headers });
}

// Turns a zod failure into a 400 with per-field messages.
export function validationError(error: z.ZodError, message = "The request is invalid."): Response {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const field = issue.path.join(".") || "_"; // "_" = a problem with the body as a whole
    (details[field] ??= []).push(issue.message);
  }
  return apiError(400, "validation_failed", message, details);
}

// LEARN: wrap every handler so an unexpected exception (database down...) becomes
// a clean 500 in the same error shape instead of a stack trace or an HTML page.
// The details are logged on the server only; clients get a generic message.
export function guard<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      // LEARN: Next.js itself uses exceptions for control flow: notFound(),
      // redirect(), and "this route needs request data, stop prerendering"
      // (raised the moment a handler reads `request.nextUrl.searchParams` during
      // the build). A blanket catch would swallow them and turn a normal signal
      // into a bogus 500. `unstable_rethrow` re-throws exactly those and does
      // nothing for real errors, so it belongs FIRST in every catch around code
      // that might call Next.js APIs.
      unstable_rethrow(error);
      console.error("API handler failed", error);
      return apiError(500, "internal_error", "Something went wrong on our side.");
    }
  };
}

// ---------------------------------------------------------------------------
// Request helpers
// ---------------------------------------------------------------------------
// Reads and parses a JSON body, answering 415 / 400 itself when it can't.
export async function readJson(request: Request): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
  // LEARN: check the declared type so a form post or plain text gets a precise
  // error. `includes` tolerates "application/json; charset=utf-8".
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return { ok: false, response: apiError(415, "unsupported_media_type", "Send the body as application/json.") };
  }
  try {
    return { ok: true, data: await request.json() };
  } catch {
    return { ok: false, response: apiError(400, "invalid_json", "The request body is not valid JSON.") };
  }
}

// ---------------------------------------------------------------------------
// Response helpers
// ---------------------------------------------------------------------------
// LEARN: conditional requests. The server derives an ETag (a fingerprint of the
// response body). The client sends it back as `If-None-Match`; if nothing
// changed we answer `304 Not Modified` with NO body, saving bandwidth and parse
// time. The client keeps using its stored copy.
export function jsonWithEtag(request: Request, body: unknown, init: ResponseInit = {}): Response {
  const payload = JSON.stringify(body);
  // `W/` marks a "weak" validator: semantically equal, not necessarily byte-identical.
  const etag = `W/"${createHash("sha1").update(payload).digest("base64url")}"`;
  const headers = new Headers(init.headers);
  headers.set("ETag", etag);
  // `no-cache` does NOT mean "don't store"; it means "store, but revalidate with
  // the server before every reuse", which is exactly what the ETag enables.
  headers.set("Cache-Control", "private, no-cache");

  const ifNoneMatch = request.headers.get("if-none-match");
  if (ifNoneMatch) {
    const sent = ifNoneMatch.split(",").map((value) => value.trim().replace(/^W\//, ""));
    if (sent.includes("*") || sent.includes(etag.replace(/^W\//, ""))) {
      return new Response(null, { status: 304, headers });
    }
  }
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new Response(payload, { ...init, headers });
}

// ---------------------------------------------------------------------------
// Public representation of a trip (DTO)
// ---------------------------------------------------------------------------
// LEARN: don't expose your storage shape. This is the API CONTRACT: empty strings
// become `null`, tags are plain objects without internal ids, image internals are
// hidden. The database can change without breaking API clients.
export type TripDto = {
  id: string;
  slug: string;
  name: string;
  destination: string;
  startDate: string | null;
  endDate: string | null;
  notes: string;
  subtitle: string | null;
  mainText: string | null;
  countries: string[];
  tags: { name: string; slug: string }[];
  images: Pick<TripImage, "src" | "alt" | "caption" | "width" | "height">[];
  url: string; // the human-readable page
};

export function toTripDto(trip: Trip): TripDto {
  return {
    id: trip.id,
    slug: trip.slug,
    name: trip.name,
    destination: trip.destination,
    startDate: trip.startDate || null,
    endDate: trip.endDate || null,
    notes: trip.notes,
    subtitle: trip.subtitle || null,
    mainText: trip.mainText || null,
    countries: trip.countries,
    tags: trip.tags.map(({ name, slug }) => ({ name, slug })),
    images: (trip.images ?? []).map(({ src, alt, caption, width, height }) => ({ src, alt, caption, width, height })),
    url: `/trip/${trip.slug}`,
  };
}

// ---------------------------------------------------------------------------
// Cache invalidation for the API's write paths
// ---------------------------------------------------------------------------
// LEARN: `revalidateTag(tag, profile)` marks cached data stale.
//   - profile "max": serve the stale copy while refreshing in the background
//     (stale-while-revalidate). Fast, but the caller may read old data.
//   - profile { expire: 0 }: nothing stale may be served; the next read waits for
//     fresh data. An API client that POSTs and then GETs expects to see its own
//     write, so we use this here. (Server Actions use `updateTag` for the same
//     effect; it just isn't allowed in Route Handlers.)
export function invalidateTripCaches(slug?: string) {
  revalidateTag(TRIPS_TAG, { expire: 0 });
  revalidateTag(TAGS_TAG, { expire: 0 });
  if (slug) revalidateTag(tripTag(slug), { expire: 0 });
}

// ---------------------------------------------------------------------------
// Bearer-token check for machine callers (schedulers, scripts)
// ---------------------------------------------------------------------------
// Returns true when the request carries `Authorization: Bearer <secret>`.
// LEARN: `timingSafeEqual` throws on buffers of different length, and checking the
// length first would leak it. Hashing both sides first gives two buffers that are
// ALWAYS the same length, so the comparison is constant-time without a length check.
export function hasBearerToken(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(token), digest(secret));
}
