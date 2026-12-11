import "server-only";
import { randomUUID } from "node:crypto";
import { getDb } from "./db";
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
};

const COLUMNS = `id, slug, name, destination, start_date::text, end_date::text, notes,
  subtitle, main_text, countries, images`;

function toTrip(row: TripRow): Trip {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    destination: row.destination,
    startDate: row.start_date ?? "",
    endDate: row.end_date ?? "",
    notes: row.notes,
    subtitle: row.subtitle ?? undefined,
    mainText: row.main_text ?? undefined,
    countries: row.countries ?? undefined,
    images: row.images ?? undefined,
  };
}

// Column values for the editable fields, in the order used by the queries below.
function draftValues(draft: TripDraft) {
  return [draft.name, draft.destination, draft.startDate || null, draft.endDate || null, draft.notes];
}

export async function listTrips(): Promise<Trip[]> {
  const { rows } = await getDb().query<TripRow>(`SELECT ${COLUMNS} FROM trips ORDER BY created_at, slug`);
  return rows.map(toTrip);
}

export async function findTripBySlug(slug: string): Promise<Trip | undefined> {
  const { rows } = await getDb().query<TripRow>(`SELECT ${COLUMNS} FROM trips WHERE slug = $1`, [slug]);
  return rows[0] ? toTrip(rows[0]) : undefined;
}

export async function insertTrip(draft: TripDraft): Promise<void> {
  const slug = `${slugify(draft.name).slice(0, 180) || "trip"}-${randomUUID().slice(0, 8)}`;
  await getDb().query(
    "INSERT INTO trips (slug, name, destination, start_date, end_date, notes) VALUES ($1, $2, $3, $4, $5, $6)",
    [slug, ...draftValues(draft)],
  );
}

export async function updateTrip(id: string, draft: TripDraft): Promise<void> {
  await getDb().query(
    "UPDATE trips SET name = $1, destination = $2, start_date = $3, end_date = $4, notes = $5 WHERE id = $6",
    [...draftValues(draft), id],
  );
}

export async function deleteTrip(id: string): Promise<void> {
  await getDb().query("DELETE FROM trips WHERE id = $1", [id]);
}
