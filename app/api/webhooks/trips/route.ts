// POST /api/webhooks/trips: lets an external system push a new trip in.
//
// WHO USES THIS? Another SERVER, not a browser: e.g. a booking service, an
// automation tool (Zapier/n8n) or your own script that says "a trip was created
// over there, add it here". It can never be a Server Action: the caller is a
// third party that has no way to invoke a private, encrypted action. A webhook
// is the textbook case for a Route Handler, so keep this one.
//
// WHY THE SIGNATURE? The URL is public, so anybody could POST to it. Only a caller
// that knows WEBHOOK_SECRET can produce a valid HMAC, which proves who sent it
// and that the body was not altered on the way. See lib/webhook.ts.
//
//   body:     {"type": "trip.created", "data": { ...same fields as POST /api/trips }}
//   headers:  X-Timestamp: <unix seconds>
//             X-Signature-256: sha256=<HMAC-SHA256(secret, `${timestamp}.${rawBody}`)>
//
// The shared secret is the WEBHOOK_SECRET environment variable.
import { z } from "zod";
import { apiError, guard, invalidateTripCaches, validationError } from "@/lib/api";
import { tripJsonSchema } from "@/lib/trip-schema";
import { insertTrip } from "@/lib/trips-repo";
import { verifyWebhook } from "@/lib/webhook";

const MAX_BODY_BYTES = 100_000;

const eventSchema = z.object({ type: z.literal("trip.created"), data: tripJsonSchema });

export const POST = guard(async (request: Request) => {
  const secret = process.env.WEBHOOK_SECRET;
  // Fail CLOSED: with no secret configured every request would be "valid" for an
  // attacker who knows that, so refuse to run at all.
  if (!secret || secret.length < 16) {
    console.error("WEBHOOK_SECRET is missing or shorter than 16 characters");
    return apiError(503, "webhook_not_configured", "Webhooks are not configured on this server.");
  }

  // LEARN: read the RAW text first, not `request.json()`. The signature covers the
  // exact bytes the sender transmitted; re-serialising parsed JSON could change
  // spacing or key order and break the comparison. Parse only AFTER verifying.
  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) return apiError(413, "payload_too_large", "The payload is too large.");

  const verdict = verifyWebhook(secret, request.headers, rawBody);
  if (!verdict.ok) {
    // 401 and a generic message: don't tell an attacker WHICH check failed.
    console.warn(`Webhook rejected: ${verdict.reason}`);
    return apiError(401, "invalid_signature", "The signature could not be verified.");
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return apiError(400, "invalid_json", "The request body is not valid JSON.");
  }
  const event = eventSchema.safeParse(json);
  if (!event.success) return validationError(event.error);

  const slug = await insertTrip(event.data.data);
  invalidateTripCaches(slug);

  // NOTE: a replayed request (inside the 5-minute window) would create a duplicate.
  // Production receivers also store an event id and ignore ids they've seen.
  return Response.json({ received: true, slug }, { status: 201, headers: { Location: `/api/trips/${slug}` } });
});
