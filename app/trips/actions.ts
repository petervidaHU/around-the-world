"use server";

import { refresh } from "next/cache";
import { deleteTrip, insertTrip, updateTrip } from "@/lib/trips-repo";
import type { TripDraft } from "@/lib/trips";

// NOTE: Server Actions can be called by anyone who can reach the app. Add
// authentication here before deploying it publicly.

export type ActionResult = { ok: true } | { ok: false; error: string };

// Arguments come from the network, so check them at runtime.
function parseDraft(input: TripDraft): TripDraft {
  const text = (value: unknown, label: string, max: number) => {
    if (typeof value !== "string" || value.length > max) {
      throw new InputError(`${label} must be at most ${max} characters.`);
    }
    return value.trim();
  };
  const date = (value: unknown, label: string) => {
    const result = text(value, label, 10);
    const valid =
      result === "" ||
      (/^\d{4}-\d{2}-\d{2}$/.test(result) &&
        !Number.isNaN(Date.parse(result)) &&
        new Date(result).toISOString().startsWith(result));
    if (!valid) throw new InputError(`${label} is not a valid date.`);
    return result;
  };

  const draft = {
    name: text(input?.name, "Name", 200),
    destination: text(input?.destination, "Destination", 200),
    startDate: date(input?.startDate, "Start date"),
    endDate: date(input?.endDate, "End date"),
    notes: text(input?.notes, "Notes", 2000),
  };
  if (!draft.name) throw new InputError("Name is required.");
  return draft;
}

class InputError extends Error {}

function parseId(id: string): string {
  if (typeof id !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    throw new InputError("Unknown trip.");
  }
  return id;
}

async function run(mutation: () => Promise<void>): Promise<ActionResult> {
  try {
    await mutation();
  } catch (error) {
    if (error instanceof InputError) return { ok: false, error: error.message };
    console.error("Trip mutation failed", error);
    return { ok: false, error: "Could not save to the database. Please try again." };
  }
  refresh();
  return { ok: true };
}

export async function createTripAction(draft: TripDraft) {
  return run(() => insertTrip(parseDraft(draft)));
}

export async function updateTripAction(id: string, draft: TripDraft) {
  return run(() => updateTrip(parseId(id), parseDraft(draft)));
}

export async function deleteTripAction(id: string) {
  return run(() => deleteTrip(parseId(id)));
}
