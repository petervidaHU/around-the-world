// LEARN: validation lives in a plain module (NOT a "use server" file) because
// a "use server" file may only export async functions. Keeping the schema
// here also lets tests and, later, Route Handlers reuse the exact same rules.
import { z } from "zod";
import { slugify, type TripDraft } from "./trips";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // keep below serverActions.bodySizeLimit
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// A form field is a string or null (absent). Trim it and treat null as "".
const text = (max: number) => z.string().trim().max(max, `Must be at most ${max} characters.`);
const date = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v).toISOString().startsWith(v)),
    "Not a valid date.",
  );

// One tag name: trimmed, 1-40 characters, must produce a non-empty slug.
export const tagNameSchema = z
  .string()
  .trim()
  .min(1, "Tag name is required.")
  .max(40, "Tag names are at most 40 characters.")
  .refine((v) => slugify(v) !== "", "Use at least one letter or number.");

// "Beach, hiking, Beach" -> ["Beach", "hiking"]: dedupe by slug, keep the first spelling.
export function dedupeTagNames(names: string[]): string[] {
  const seen = new Map<string, string>();
  for (const raw of names) {
    const name = raw.trim();
    if (name && !seen.has(slugify(name))) seen.set(slugify(name), name);
  }
  return [...seen.values()];
}

// LEARN: the plain text fields are shared by the HTML-form schema and the JSON
// API schema below, so a rule (like "name is at most 200 characters") is written
// ONCE and both entry points stay consistent. `.default("")` lets API clients
// omit optional fields; forms always send them anyway.
const baseFields = {
  name: text(200).min(1, "Name is required."),
  destination: text(200).default(""),
  startDate: date.default(""),
  endDate: date.default(""),
  notes: text(2000).default(""),
  subtitle: text(200).default(""),
  mainText: text(20000).default(""),
};

// Cross-field rule, written once. The error is attached to `endDate` so the form
// shows it under that input and the API reports it under `details.endDate`.
const endNotBeforeStart = {
  check: (t: { startDate: string; endDate: string }) => !t.startDate || !t.endDate || t.endDate >= t.startDate,
  params: { path: ["endDate"], message: "End date must not be before the start date." },
};

const countryList = z.array(z.string().trim().min(1).max(80, "A country name is too long.")).max(30, "At most 30 countries.");
const tagList = z.array(tagNameSchema).max(15, "At most 15 tags per trip.");

// Shape of an HTML form: ONE text input per list, "Italy, France" -> ["Italy", "France"].
export const tripSchema = z
  .object({
    ...baseFields,
    countries: z
      .string()
      .transform((v) => v.split(",").map((c) => c.trim()).filter(Boolean))
      .pipe(countryList),
    tags: z.string().transform((v) => dedupeTagNames(v.split(","))).pipe(tagList),
  })
  .refine(endNotBeforeStart.check, endNotBeforeStart.params);

// Shape of a JSON API body: real arrays. `strictObject` REJECTS unknown keys, so a
// typo like "startdate" is a 400 instead of being silently ignored.
export const tripJsonSchema = z
  .strictObject({
    ...baseFields,
    countries: countryList.default([]),
    tags: tagList.transform(dedupeTagNames).default([]),
  })
  .refine(endNotBeforeStart.check, endNotBeforeStart.params);

export const imageMetaSchema = z.object({ alt: text(200), caption: text(300) });

export type FieldErrors = Partial<Record<string, string[]>>;

// What a form action hands back to useActionState. `values` echoes what the user
// typed: React resets uncontrolled forms after an action, so without it a
// validation error would wipe everything they entered.
export type FormState =
  | { status: "idle" }
  | { status: "success"; message: string }
  | { status: "error"; message: string; fieldErrors?: FieldErrors; values?: Record<string, string> };

// Pulls the string fields out of FormData. Anything non-string (e.g. a File in
// a text slot) becomes "" instead of crashing.
export function formStrings(formData: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(
    keys.map((key) => {
      const value = formData.get(key);
      return [key, typeof value === "string" ? value : ""];
    }),
  );
}

export const TRIP_FORM_KEYS = ["name", "destination", "startDate", "endDate", "notes", "subtitle", "mainText", "countries", "tags"];

export function parseTripForm(formData: FormData):
  | { ok: true; draft: TripDraft; alt: string; caption: string; values: Record<string, string> }
  | { ok: false; fieldErrors: FieldErrors; values: Record<string, string> } {
  const values = formStrings(formData, [...TRIP_FORM_KEYS, "imageAlt", "imageCaption"]);
  const trip = tripSchema.safeParse(values);
  const meta = imageMetaSchema.safeParse({ alt: values.imageAlt, caption: values.imageCaption });
  if (trip.success && meta.success) return { ok: true, draft: trip.data, alt: meta.data.alt, caption: meta.data.caption, values };
  return {
    ok: false,
    values,
    fieldErrors: {
      ...(trip.success ? {} : z.flattenError(trip.error).fieldErrors),
      ...(meta.success ? {} : { imageAlt: meta.error.issues.map((i) => i.message) }),
    },
  };
}
