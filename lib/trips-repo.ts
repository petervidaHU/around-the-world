import "server-only";
// LEARN: `cacheLife` and `cacheTag` are the two functions that configure a
// `"use cache"` scope. They are only valid INSIDE one (calling them elsewhere
// throws), and they come from `next/cache`, not `next/server`.
import { cacheLife, cacheTag } from "next/cache";
import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import type { PoolClient } from "pg";
import { refreshStatsViewQuietly } from "./stats-refresh";
import { setTripTags } from "./tags-repo";
import type { Tag } from "./tags";
import type { TripQuery } from "./trip-query";
import { slugify, type Trip, type TripDraft, type TripImage } from "./trips";

type TripRow = {
  id: string;
  slug: string;
  name: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  notes: string;
  subtitle: string | null;
  main_text: string | null;
  countries: string[] | null;
  images: TripImage[] | null;
  tags: Tag[]; // aggregated by the query below
};

const COLUMNS = `id, slug, name, destination, start_date::text, end_date::text, notes,
  subtitle, main_text, countries, images,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'slug', g.slug) ORDER BY lower(g.name))
              FROM trip_tags tt JOIN tags g ON g.id = tt.tag_id WHERE tt.trip_id = trips.id), '[]'::jsonb) AS tags`;

function toTrip(row: TripRow): Trip {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    destination: row.destination,
    startDate: row.start_date ?? "",
    endDate: row.end_date ?? "",
    notes: row.notes,
    subtitle: row.subtitle ?? "",
    mainText: row.main_text ?? "",
    countries: row.countries ?? [],
    images: row.images ?? undefined,
    tags: row.tags,
  };
}

// Column values for the editable fields, in the order used by the queries below.
// Empty optional text is stored as NULL so "not set" has one representation.
function draftValues(draft: Omit<TripDraft, "tags">) {
  return [
    draft.name,
    draft.destination,
    draft.startDate || null,
    draft.endDate || null,
    draft.notes,
    draft.subtitle || null,
    draft.mainText || null,
    draft.countries.length > 0 ? draft.countries : null,
  ];
}

// ---------------------------------------------------------------------------
// READS: cached with `"use cache"` (Cache Components, enabled in next.config.ts)
// ---------------------------------------------------------------------------
// LEARN: the `"use cache"` directive must be the FIRST statement of the async
// function. Next.js then:
//   1. builds a cache key from the build ID + function ID + serialized
//      arguments (so `findTripBySlug("a")` and `findTripBySlug("b")` are two
//      separate entries),
//   2. runs the body on a miss and stores the RETURN VALUE (it must be
//      serializable: plain objects, arrays, strings... not class instances),
//   3. returns the stored value on a hit, skipping the database entirely.
// During `next build` the result becomes part of the page's static shell, so
// the first visitor gets prerendered HTML instead of waiting for Postgres.
//
// LEARN: a cached scope may NOT read cookies(), headers() or searchParams.
// Anything request-specific must be read outside and passed in as an argument,
// which also makes it part of the cache key.

// Tag names live in one place so reads and writes can never drift apart.
// LEARN: tags are the link between "what is cached" (cacheTag) and "what to
// throw away" (updateTag / revalidateTag). They are case-sensitive and may be
// at most 256 characters.
export const TRIPS_TAG = "trips"; // every cached trip query
export const tripTag = (slug: string) => `trip:${slug}`; // one trip detail

// `tag` is a tag SLUG (from ?tag=). LEARN: the filter value comes from the URL, a
// runtime value, so the page reads searchParams OUTSIDE this cached function and
// passes it in as an ARGUMENT. Arguments are part of the cache key, so each
// filter gets its own cache entry: "all trips", "hiking", "beach"...
export async function listTrips(tag?: string): Promise<Trip[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TRIPS_TAG);

  const { rows } = await getDb().query<TripRow>(
    `SELECT ${COLUMNS} FROM trips
      WHERE $1::text IS NULL OR EXISTS (
        SELECT 1 FROM trip_tags tt JOIN tags g ON g.id = tt.tag_id WHERE tt.trip_id = trips.id AND g.slug = $1)
      ORDER BY created_at, slug`,
    [tag ?? null],
  );
  return rows.map(toTrip);
}

async function selectTripBySlug(slug: string): Promise<Trip | undefined> {
  const { rows } = await getDb().query<TripRow>(`SELECT ${COLUMNS} FROM trips WHERE slug = $1`, [slug]);
  return rows[0] ? toTrip(rows[0]) : undefined;
}

export async function findTripBySlug(slug: string): Promise<Trip | undefined> {
  "use cache";
  cacheLife("hours");
  // LEARN: a function can carry several tags. The detail page is tagged with
  // the shared list tag (invalidate "all trips" in one call) AND its own tag
  // (invalidate just this trip after an edit, leaving other trips cached).
  // `slug` is an argument, so it is automatically part of the cache key too.
  cacheTag(TRIPS_TAG, tripTag(slug));
  return selectTripBySlug(slug);
}

// LEARN: read-modify-write must start from FRESH data. A PATCH handler that merged
// its changes into a cached (possibly stale) copy could silently undo someone
// else's edit, so the write paths of the API use this uncached variant.
export const findTripBySlugFresh = selectTripBySlug;

// Column each whitelisted sort name maps to. `lower()` makes text sorting
// case-insensitive.
const SORT_SQL: Record<TripQuery["sort"], string> = {
  startDate: "start_date",
  endDate: "end_date",
  name: "lower(name)",
  destination: "lower(destination)",
  createdAt: "created_at",
};

// Escapes LIKE wildcards so a search for "100%" matches the text "100%" instead
// of acting as a pattern.
const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

// UNCACHED search with filters, sorting and pagination. Used directly by the CSV
// export (which streams page after page) and wrapped by `searchTrips` below.
export async function queryTrips(query: TripQuery): Promise<{ items: Trip[]; total: number }> {
  // Build the WHERE clause with numbered placeholders ($1, $2...). LEARN: values
  // travel in `params`, NEVER inside the SQL string; that is what prevents SQL
  // injection. Only the whitelisted ORDER BY column is interpolated.
  const where: string[] = [];
  const params: unknown[] = [];
  const bind = (value: unknown) => `$${params.push(value)}`; // push returns the new length

  if (query.q) {
    const pattern = bind(`%${escapeLike(query.q)}%`);
    where.push(
      `(name ILIKE ${pattern} OR destination ILIKE ${pattern} OR notes ILIKE ${pattern} OR main_text ILIKE ${pattern})`,
    );
  }
  if (query.tag) {
    where.push(
      `EXISTS (SELECT 1 FROM trip_tags tt JOIN tags g ON g.id = tt.tag_id WHERE tt.trip_id = trips.id AND g.slug = ${bind(query.tag)})`,
    );
  }
  if (query.country) {
    where.push(`EXISTS (SELECT 1 FROM unnest(countries) c WHERE lower(c) = lower(${bind(query.country)}))`);
  }
  if (query.year) {
    // Overlap test: a trip from 28 Dec to 3 Jan belongs to BOTH years.
    const year = bind(query.year);
    where.push(`(start_date <= make_date(${year}, 12, 31) AND COALESCE(end_date, start_date) >= make_date(${year}, 1, 1))`);
  }
  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const direction = query.order === "asc" ? "ASC" : "DESC";

  // The count query needs the filter params only, not LIMIT/OFFSET.
  const filterParams = [...params];
  const limit = bind(query.pageSize);
  const offset = bind((query.page - 1) * query.pageSize);
  const pool = getDb();
  // Two independent queries run in parallel on two pooled connections.
  const [list, count] = await Promise.all([
    pool.query<TripRow>(
      // NULLS LAST keeps undated trips at the end for both directions; `slug` makes
      // the order deterministic, which pagination needs (no duplicates between pages).
      `SELECT ${COLUMNS} FROM trips ${whereSql} ORDER BY ${SORT_SQL[query.sort]} ${direction} NULLS LAST, slug LIMIT ${limit} OFFSET ${offset}`,
      params,
    ),
    pool.query<{ total: number }>(`SELECT count(*)::int AS total FROM trips ${whereSql}`, filterParams),
  ]);
  return { items: list.rows.map(toTrip), total: count.rows[0].total };
}

// Cached variant for GET /api/trips. LEARN: the whole `query` object is the cache
// key, so every distinct combination of filters/page gets its own entry. That is
// fine for a short lifetime (`minutes`); for unbounded free-text search you would
// skip caching, or cache only the common cases.
export async function searchTrips(query: TripQuery): Promise<{ items: Trip[]; total: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TRIPS_TAG); // the same tag the Server Actions expire, so both write paths stay correct
  return queryTrips(query);
}

// Cheap fingerprint of the whole table, used by the SSE endpoint to detect changes.
export async function getTripsVersion(): Promise<{ count: number; version: string }> {
  const { rows } = await getDb().query<{ count: number; version: string }>(
    `SELECT count(*)::int AS count,
            md5(coalesce(string_agg(slug || name || destination || notes || coalesce(start_date::text, ''), '|' ORDER BY slug), '')) AS version
       FROM trips`,
  );
  return rows[0];
}

// Only the slugs, for `generateStaticParams` on the detail route.
export async function listTripSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TRIPS_TAG); // a new/deleted trip changes this list too
  const { rows } = await getDb().query<{ slug: string }>("SELECT slug FROM trips ORDER BY created_at, slug");
  return rows.map((row) => row.slug);
}

// ---------------------------------------------------------------------------
// WRITES: never cached. They return the slug(s) they touched so the Server
// Action knows exactly which cache tags to invalidate.
// ---------------------------------------------------------------------------

// An uploaded image, already validated and measured by the Server Action.
export type NewImage = { data: Buffer; contentType: string; width: number; height: number; alt: string; caption: string };

// Runs `work` in one database transaction: either every statement is applied
// or none is. A trip row and its image row can never get out of step.
async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getDb().connect(); // check one connection out of the pool
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {}); // keep the original error
    throw error;
  } finally {
    client.release(); // ALWAYS return the connection, or the pool runs dry
  }
}

// Stores the bytes and appends a pointer to the trip's `images` JSON.
async function attachImage(client: PoolClient, tripId: string, image: NewImage) {
  const { rows } = await client.query<{ id: string }>(
    "INSERT INTO trip_images (trip_id, content_type, data) VALUES ($1, $2, $3) RETURNING id",
    [tripId, image.contentType, image.data],
  );
  const entry: TripImage = {
    id: rows[0].id,
    src: `/api/trip-images/${rows[0].id}`,
    alt: image.alt,
    caption: image.caption,
    width: image.width,
    height: image.height,
  };
  await client.query("UPDATE trips SET images = COALESCE(images, '[]'::jsonb) || $1::jsonb WHERE id = $2", [
    JSON.stringify([entry]),
    tripId,
  ]);
}

// Tag names are stored in a join table, not in the trips row.
const DRAFT_COLUMNS = "name, destination, start_date, end_date, notes, subtitle, main_text, countries";

export async function insertTrip(draft: TripDraft, image?: NewImage): Promise<string> {
  const slug = `${slugify(draft.name).slice(0, 180) || "trip"}-${randomUUID().slice(0, 8)}`;
  const created = await transaction(async (client) => {
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO trips (slug, ${DRAFT_COLUMNS}) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [slug, ...draftValues(draft)],
    );
    await setTripTags(client, rows[0].id, draft.tags);
    if (image) await attachImage(client, rows[0].id, image);
    return slug;
  });
  // LEARN: refresh AFTER the transaction committed (the view must see the new row)
  // and BEFORE the caller expires the cache tags, so the re-render that follows
  // can never re-cache the old statistics.
  await refreshStatsViewQuietly();
  return created;
}

// `RETURNING slug` gives us the slug without a second query. `undefined` means
// no row matched (already deleted), so there is nothing to invalidate.
export async function updateTrip(id: string, draft: TripDraft, image?: NewImage): Promise<string | undefined> {
  const slug = await transaction(async (client) => {
    const { rows } = await client.query<{ slug: string }>(
      `UPDATE trips SET name = $1, destination = $2, start_date = $3, end_date = $4, notes = $5,
         subtitle = $6, main_text = $7, countries = $8 WHERE id = $9 RETURNING slug`,
      [...draftValues(draft), id],
    );
    if (rows[0]) {
      await setTripTags(client, id, draft.tags);
      if (image) await attachImage(client, id, image);
    }
    return rows[0]?.slug;
  });
  if (slug) await refreshStatsViewQuietly();
  return slug;
}

export async function deleteTrip(id: string): Promise<string | undefined> {
  // trip_images rows go too: the foreign key is ON DELETE CASCADE.
  const { rows } = await getDb().query<{ slug: string }>("DELETE FROM trips WHERE id = $1 RETURNING slug", [id]);
  if (rows[0]) await refreshStatsViewQuietly();
  return rows[0]?.slug;
}

export async function removeTripImage(tripId: string, imageId: string): Promise<string | undefined> {
  return transaction(async (client) => {
    await client.query("DELETE FROM trip_images WHERE id = $1 AND trip_id = $2", [imageId, tripId]);
    // Rebuild the JSON array without the removed entry.
    const { rows } = await client.query<{ slug: string }>(
      `UPDATE trips SET images = (
         SELECT COALESCE(jsonb_agg(e), '[]'::jsonb) FROM jsonb_array_elements(COALESCE(images, '[]'::jsonb)) e
         WHERE e->>'id' IS DISTINCT FROM $1::text
       ) WHERE id = $2 RETURNING slug`,
      [imageId, tripId],
    );
    return rows[0]?.slug;
  });
}

// Used by the image Route Handler. Not cached: the handler sets HTTP caching
// headers instead (the URL contains a unique id, so the bytes never change).
export async function getImageFile(id: string): Promise<{ data: Buffer; contentType: string } | undefined> {
  const { rows } = await getDb().query<{ data: Buffer; content_type: string }>(
    "SELECT data, content_type FROM trip_images WHERE id = $1",
    [id],
  );
  return rows[0] ? { data: rows[0].data, contentType: rows[0].content_type } : undefined;
}
