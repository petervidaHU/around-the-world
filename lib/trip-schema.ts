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

export const tripSchema = z
  .object({
    name: text(200).min(1, "Name is required."),
    destination: text(200),
    startDate: date,
    endDate: date,
    notes: text(2000),
    subtitle: text(200),
    mainText: text(20000),
    // The form has ONE text input; "Italy, France" becomes ["Italy", "France"].
    countries: z
      .string()
      .transform((v) => v.split(",").map((c) => c.trim()).filter(Boolean))
      .pipe(z.array(z.string().max(80, "A country name is too long.")).max(30, "At most 30 countries.")),
    tags: z
      .string()
      .transform((v) => {
        // "Beach, hiking, Beach" -> ["Beach", "hiking"]: dedupe by slug, keep first spelling.
        const seen = new Map<string, string>();
        for (const part of v.split(",")) {
          const name = part.trim();
          if (name && !seen.has(slugify(name))) seen.set(slugify(name), name);
        }
        return [...seen.values()];
      })
      .pipe(z.array(tagNameSchema).max(15, "At most 15 tags per trip.")),
  })
  // Cross-field rule: error is attached to `endDate` so it shows under that input.
  .refine((t) => !t.startDate || !t.endDate || t.endDate >= t.startDate, {
    path: ["endDate"],
    message: "End date must not be before the start date.",
  });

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
