"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { tagNameSchema, type FormState } from "@/lib/trip-schema";
import { createTag, deleteTag, DuplicateTagError, renameTag, TAGS_TAG } from "@/lib/tags-repo";
import { TRIPS_TAG } from "@/lib/trips-repo";
import type { ActionResult } from "@/app/trips/actions";

// NOTE: add authentication here before deploying publicly (Phase 6).

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

// Validate -> write -> invalidate, shared by create and rename.
async function saveTag(
  action: string,
  formData: FormData,
  write: (name: string) => Promise<boolean | void>,
): Promise<FormState> {
  const raw = formData.get("name");
  const values = { name: typeof raw === "string" ? raw : "" };
  const parsed = tagNameSchema.safeParse(values.name);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted field.",
      fieldErrors: { name: parsed.error.issues.map((i) => i.message) },
      values,
    };
  }
  try {
    if ((await write(parsed.data)) === false) return { status: "error", message: "Unknown tag.", values };
  } catch (error) {
    if (error instanceof DuplicateTagError) {
      return {
        status: "error",
        message: "A tag with that name already exists.",
        fieldErrors: { name: ["A tag with that name already exists."] },
        values,
      };
    }
    console.error(`Tag ${action} failed`, error);
    return { status: "error", message: "Could not save the tag. Please try again.", values };
  }
  invalidate(action);
  return { status: "success", message: "Saved." };
}

// LEARN: a tag's name appears inside every trip that carries it (the trips query
// joins it in), so changing or removing a tag must expire BOTH cache tags:
// "tags" (the tag list and counts) and "trips" (every cached trip list/detail).
function invalidate(action: string) {
  updateTag(TAGS_TAG);
  updateTag(TRIPS_TAG);
  after(() => console.info(`[audit] ${action} tag at ${new Date().toISOString()}`));
}

export async function createTagAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return saveTag("create", formData, async (name) => {
    await createTag(name);
  });
}

export async function renameTagAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!isUuid(id)) return { status: "error", message: "Unknown tag." };
  return saveTag("rename", formData, (name) => renameTag(id, name));
}

export async function deleteTagAction(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: "Unknown tag." };
  try {
    await deleteTag(id);
  } catch (error) {
    console.error("Tag delete failed", error);
    return { ok: false, error: "Could not delete the tag. Please try again." };
  }
  invalidate("delete");
  return { ok: true };
}
