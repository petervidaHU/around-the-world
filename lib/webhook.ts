import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// A webhook is an HTTP call made BY another system TO you. Anyone on the internet
// can POST to your URL, so the receiver must PROVE the sender is who it claims
// to be. The standard recipe is an HMAC signature:
//   1. sender and receiver share a secret (never sent over the wire),
//   2. the sender computes HMAC-SHA256(secret, timestamp + "." + rawBody),
//   3. it sends the result in a header; the receiver recomputes and compares.
// The timestamp is part of the signed text so a captured request can't be
// replayed days later.

export const SIGNATURE_HEADER = "x-signature-256"; // value: "sha256=<hex>"
export const TIMESTAMP_HEADER = "x-timestamp"; // unix seconds
const TOLERANCE_SECONDS = 5 * 60;

export function sign(secret: string, timestamp: string, rawBody: string): string {
  return "sha256=" + createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
}

export type VerifyResult = { ok: true } | { ok: false; reason: "missing_headers" | "stale_timestamp" | "bad_signature" };

export function verifyWebhook(secret: string, headers: Headers, rawBody: string, now = Date.now()): VerifyResult {
  const timestamp = headers.get(TIMESTAMP_HEADER);
  const signature = headers.get(SIGNATURE_HEADER);
  if (!timestamp || !signature) return { ok: false, reason: "missing_headers" };

  // Reject old (or far-future) timestamps: limits how long a leaked request is useful.
  const age = Math.abs(now / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) return { ok: false, reason: "stale_timestamp" };

  const expected = Buffer.from(sign(secret, timestamp, rawBody));
  const received = Buffer.from(signature);
  // LEARN: compare secrets in CONSTANT time. `===` stops at the first differing
  // character, and that timing difference can leak the correct signature one byte
  // at a time. `timingSafeEqual` requires equal lengths, hence the length check.
  const valid = expected.length === received.length && timingSafeEqual(expected, received);
  return valid ? { ok: true } : { ok: false, reason: "bad_signature" };
}
