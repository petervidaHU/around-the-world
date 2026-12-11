import "server-only";
import type { PoolClient } from "pg";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "./db";
import type { Tag, TagWithCount } from "./tags";
import { slugify } from "./trips";

// Cache tag for everything derived from the tags table (names, usage counts).
// NOTE: trip rows embed their tags, so renaming/deleting a tag must ALSO expire
// the trips cache tag; the actions do both.
export const TAGS_TAG = "tags";

export async function listTags(): Promise<TagWithCount[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS_TAG);
  const { rows } = await getDb().query<{ id: string; name: string; slug: string; trip_count: number }>(
    `SELECT g.id, g.name, g.slug, count(tt.trip_id)::int AS trip_count
       FROM tags g LEFT JOIN trip_tags tt ON tt.tag_id = g.id
      GROUP BY g.id ORDER BY lower(g.name)`,
  );
  return rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, tripCount: r.trip_count }));
}

// ---- Writes (never cached) -------------------------------------------------

export class DuplicateTagError extends Error {}

// Postgres error 23505 = unique_violation (another tag already has this slug).
const isUniqueViolation = (error: unknown) => (error as { code?: string })?.code === "23505";

export async function createTag(name: string): Promise<void> {
  try {
    await getDb().query("INSERT INTO tags (slug, name) VALUES ($1, $2)", [slugify(name), name]);
  } catch (error) {
    if (isUniqueViolation(error)) throw new DuplicateTagError();
    throw error;
  }
}

export async function renameTag(id: string, name: string): Promise<boolean> {
  try {
    const { rowCount } = await getDb().query("UPDATE tags SET name = $1, slug = $2 WHERE id = $3", [
      name,
      slugify(name),
      id,
    ]);
    return rowCount === 1;
  } catch (error) {
    if (isUniqueViolation(error)) throw new DuplicateTagError();
    throw error;
  }
}

export async function deleteTag(id: string): Promise<boolean> {
  // trip_tags rows go too: the foreign key is ON DELETE CASCADE.
  const { rowCount } = await getDb().query("DELETE FROM tags WHERE id = $1", [id]);
  return rowCount === 1;
}

// Makes a trip carry EXACTLY these tags. Runs inside the caller's transaction
// so the trip row and its labels change together or not at all.
export async function setTripTags(client: PoolClient, tripId: string, names: string[]): Promise<void> {
  await client.query("DELETE FROM trip_tags WHERE trip_id = $1", [tripId]);
  if (names.length === 0) return;
  // Find-or-create each tag by slug. `DO UPDATE SET slug = tags.slug` is a no-op
  // update whose only job is to make RETURNING yield the existing row too
  // (DO NOTHING would return nothing for tags that already exist).
  const { rows } = await client.query<Pick<Tag, "id">>(
    `INSERT INTO tags (slug, name) SELECT s, n FROM unnest($1::text[], $2::text[]) AS t(s, n)
     ON CONFLICT (slug) DO UPDATE SET slug = tags.slug RETURNING id`,
    [names.map(slugify), names],
  );
  await client.query(
    "INSERT INTO trip_tags (trip_id, tag_id) SELECT $1, unnest($2::uuid[]) ON CONFLICT DO NOTHING",
    [tripId, rows.map((r) => r.id)],
  );
}
