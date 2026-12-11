"use server";

// LEARN: "use server" at the top makes EVERY export of this file a Server
// Action: an async function that runs on the server but can be called from a
// Client Component (or a <form action>). Next.js turns each one into a hidden
// POST endpoint with an encrypted ID. Because anyone can POST to it, treat every
// argument as untrusted input: validate it here, never only in the browser.
// A "use server" file may ONLY export async functions, which is why the zod
// schema and the types live in lib/trip-schema.ts instead.

// `updateTag` (next/cache) only works inside a Server Action. It expires tagged
// cache entries immediately, so the next render waits for fresh data
// ("read-your-own-writes"). `after` (next/server) runs work once the response
// has been sent. `redirect`/`notFound` (next/navigation) END the function by
// throwing a special control-flow error.
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import sharp from "sharp";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  parseTripForm,
  type FormState,
} from "@/lib/trip-schema";
import { TAGS_TAG } from "@/lib/tags-repo";
import type { TripDraft } from "@/lib/trips";
import {
  deleteTrip,
  insertTrip,
  removeTripImage,
  TRIPS_TAG,
  tripTag,
  updateTrip,
  type NewImage,
} from "@/lib/trips-repo";

// NOTE: Server Actions can be called by anyone who can reach the app. Add
// authentication here before deploying it publicly (Phase 6).

export type ActionResult = { ok: true } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

class InputError extends Error {}

// Turns an uploaded <input type="file"> into a validated, measured image.
// Returns undefined when the user chose no file (browsers still send an empty
// File with size 0 in that case).
async function readImage(formData: FormData, alt: string, caption: string): Promise<NewImage | undefined> {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return undefined;

  // LEARN: `file.type` is just what the browser CLAIMS. Check the size first
  // (cheap), then let sharp read the real bytes: it throws on anything that is
  // not a decodable image, and reports the true format and dimensions.
  if (file.size > MAX_IMAGE_BYTES) throw new InputError("The image must be 5 MB or smaller.");
  const data = Buffer.from(await file.arrayBuffer());
  const meta = await sharp(data)
    .metadata()
    .catch(() => undefined);
  const contentType = meta?.format ? `image/${meta.format}` : "";
  if (!meta?.width || !meta.height || !ALLOWED_IMAGE_TYPES.includes(contentType)) {
    throw new InputError("Upload a JPEG, PNG, WebP or GIF image.");
  }
  return { data, contentType, width: meta.width, height: meta.height, alt, caption };
}

// Shared by create and update: validate -> save -> invalidate caches.
// `save` resolves to the slug of the trip it touched (undefined = no row matched).
async function submitTrip(
  action: string,
  formData: FormData,
  save: (parsed: { draft: TripDraft }, image?: NewImage) => Promise<string | undefined>,
): Promise<{ state: FormState; slug?: string }> {
  // 1. Validate. Failures are RETURNED as state (not thrown) so the form can
  //    show them next to the right inputs.
  const parsed = parseTripForm(formData);
  if (!parsed.ok) {
    return {
      state: {
        status: "error",
        message: "Please fix the highlighted fields.",
        fieldErrors: parsed.fieldErrors,
        values: parsed.values,
      },
    };
  }

  let slug: string | undefined;
  try {
    const image = await readImage(formData, parsed.alt, parsed.caption);
    slug = await save(parsed, image);
  } catch (error) {
    const message =
      error instanceof InputError ? error.message : "Could not save to the database. Please try again.";
    if (!(error instanceof InputError)) console.error(`Trip ${action} failed`, error);
    return { state: { status: "error", message, values: parsed.values } };
  }

  // 2. Invalidate AFTER the write succeeded, never before, otherwise a concurrent
  //    render could re-cache the old row. "trips" expires the list and the static
  //    params; the per-trip tag expires only that trip's detail page.
  updateTag(TRIPS_TAG);
  updateTag(TAGS_TAG); // tag usage counts and the filter bar change with the trip's labels
  if (slug) updateTag(tripTag(slug));

  // 3. `after` runs once the response is on its way: slow side effects (audit
  //    log, analytics, e-mail) add no latency for the user.
  after(() => console.info(`[audit] ${action} trip ${slug ?? "(no match)"} at ${new Date().toISOString()}`));

  return { state: { status: "success", message: "Saved." }, slug };
}

// LEARN: the (prevState, formData) signature is what `useActionState` expects.
// React calls it with the previous return value first, then the submitted
// FormData. Works without JavaScript too (progressive enhancement), because
// the <form action={...}> is a real HTML form post until React hydrates.
export async function createTripAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { state, slug } = await submitTrip("create", formData, (parsed, image) =>
    insertTrip(parsed.draft, image),
  );
  // LEARN: redirect() throws, so it must be OUTSIDE any try/catch, and anything
  // after it never runs. That is why the cache invalidation happened first.
  // In a Server Action it navigates the client in the same round trip.
  if (state.status === "success" && slug) redirect(`/trip/${slug}`);
  return state;
}

// LEARN: `id` is NOT in the form; the client binds it with
// `updateTripAction.bind(null, id)`, which leaves (prevState, formData) for
// useActionState. A bound argument is still client-controlled input, so it is
// validated like everything else.
export async function updateTripAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!isUuid(id)) return { status: "error", message: "Unknown trip." };
  const { state } = await submitTrip("update", formData, (parsed, image) => updateTrip(id, parsed.draft, image));
  return state;
}

export async function deleteTripAction(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: "Unknown trip." };
  let slug: string | undefined;
  try {
    slug = await deleteTrip(id);
  } catch (error) {
    console.error("Trip delete failed", error);
    return { ok: false, error: "Could not delete the trip. Please try again." };
  }
  updateTag(TRIPS_TAG);
  updateTag(TAGS_TAG);
  if (slug) updateTag(tripTag(slug));
  after(() => console.info(`[audit] delete trip ${slug ?? "(no match)"} at ${new Date().toISOString()}`));
  return { ok: true };
}

export async function removeTripImageAction(tripId: string, imageId: string): Promise<ActionResult> {
  if (!isUuid(tripId) || !isUuid(imageId)) return { ok: false, error: "Unknown image." };
  let slug: string | undefined;
  try {
    slug = await removeTripImage(tripId, imageId);
  } catch (error) {
    console.error("Image removal failed", error);
    return { ok: false, error: "Could not remove the image. Please try again." };
  }
  if (slug) updateTag(tripTag(slug)); // only the detail page shows images
  return { ok: true };
}
