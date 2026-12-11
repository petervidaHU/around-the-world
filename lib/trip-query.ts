// Query-string contract of GET /api/trips (and the CSV export). Shared by the
// Route Handlers and the repository, so the SQL layer only ever sees values that
// already passed validation.
import { z } from "zod";

// LEARN: whitelist of sortable fields. The client sends a NAME ("startDate"); the
// repository maps it to a column. User input is never pasted into SQL.
export const SORT_FIELDS = ["startDate", "endDate", "name", "destination", "createdAt"] as const;

export const tripQuerySchema = z.object({
  q: z.string().trim().max(100).optional(), // free-text search
  tag: z.string().trim().max(60).optional(), // tag slug
  country: z.string().trim().max(80).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(), // trips overlapping this year
  sort: z.enum(SORT_FIELDS).default("startDate"),
  order: z.enum(["asc", "desc"]).default("desc"),
  // LEARN: URL values are always strings; z.coerce.number() converts "2" to 2.
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type TripQuery = z.infer<typeof tripQuerySchema>;

export function parseTripQuery(params: URLSearchParams) {
  // `?q=` (empty) means "not provided"; drop empty values before validating.
  const entries = [...params.entries()].filter(([, value]) => value !== "");
  return tripQuerySchema.safeParse(Object.fromEntries(entries));
}
