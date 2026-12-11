import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "./db";
import {
  longestStreak,
  type CountryStat,
  type FilterOptions,
  type MonthStat,
  type StatsFilters,
  type StatsSummary,
  type Streak,
  type TagStat,
  type TripHighlight,
  type YearStat,
} from "./stats";
import { TRIPS_TAG } from "./trips-repo";

// Cache tag for everything on the statistics page. Each cached function below also
// carries TRIPS_TAG, so ANY trip write (Server Action, API, webhook) already expires
// the statistics. STATS_TAG exists so the stats can be expired on their own, e.g.
// by the scheduled refresh endpoint.
export const STATS_TAG = "stats";

// ---------------------------------------------------------------------------
// Definitions (the numbers are only as honest as these rules):
//   completed trip = has a start date and its last known day is today or earlier
//   duration       = end - start + 1 days (inclusive); no end date = one day
//   attribution    = a trip counts in the year/month it STARTED
//   planned        = starts in the future; undated = no dates at all
// ---------------------------------------------------------------------------
const COMPLETED = "start_date IS NOT NULL AND COALESCE(end_date, start_date) <= CURRENT_DATE";
const DAYS = "(COALESCE(end_date, start_date) - start_date + 1)";

// Builds `WHERE ...` from the validated filters. LEARN: same rule as the trips
// query: values go in `params` ($1, $2...), never into the SQL string.
function whereClause(
  filters: StatsFilters,
  base: string | null = COMPLETED,
): { sql: string; params: unknown[] } {
  const parts: string[] = base ? [base] : [];
  const params: unknown[] = [];
  const bind = (value: unknown) => `$${params.push(value)}`;
  if (filters.year) parts.push(`EXTRACT(YEAR FROM start_date) = ${bind(filters.year)}`);
  if (filters.country) {
    parts.push(`EXISTS (SELECT 1 FROM unnest(countries) c WHERE lower(c) = lower(${bind(filters.country)}))`);
  }
  return { sql: parts.length > 0 ? `WHERE ${parts.join(" AND ")}` : "", params };
}

// LEARN: every function below is its own cache entry (the `filters` argument is part
// of the key) and starts with the same three lines: directive, lifetime, tags.
// "hours" is a deliberate trade-off: CURRENT_DATE is evaluated inside SQL, so a
// trip that ENDS today flips from "planned" to "completed" at the next refresh at
// the latest, not at midnight sharp.

export async function getSummary(filters: StatsFilters): Promise<StatsSummary> {
  "use cache";
  cacheLife("hours");
  cacheTag(STATS_TAG, TRIPS_TAG);

  const done = whereClause(filters);
  const all = whereClause(filters, null); // planned/undated trips are not "completed"
  const pool = getDb();

  // Four independent queries -> run them in parallel on separate pooled connections.
  const [totals, countries, extremes, upcoming] = await Promise.all([
    pool.query<{ trips: number; days: number }>(
      `SELECT count(*)::int AS trips, COALESCE(sum(${DAYS}), 0)::int AS days FROM trips ${done.sql}`,
      done.params,
    ),
    pool.query<{ total: number }>(
      // DISTINCT: Italy visited on three trips is still ONE country.
      `SELECT count(DISTINCT lower(c))::int AS total FROM trips, unnest(countries) AS c ${done.sql}`,
      done.params,
    ),
    pool.query<{ kind: "longest" | "shortest"; name: string; slug: string; days: number; start: string }>(
      // One query, two rows: UNION ALL of two "top 1" subqueries. The parentheses
      // are required so each ORDER BY / LIMIT applies to its own half.
      `(SELECT 'longest' AS kind, name, slug, ${DAYS} AS days, start_date::text AS start
          FROM trips ${done.sql} ORDER BY ${DAYS} DESC, start_date DESC LIMIT 1)
       UNION ALL
       (SELECT 'shortest', name, slug, ${DAYS}, start_date::text
          FROM trips ${done.sql} ORDER BY ${DAYS} ASC, start_date DESC LIMIT 1)`,
      done.params,
    ),
    pool.query<{ planned: number; undated: number }>(
      `SELECT count(*) FILTER (WHERE start_date > CURRENT_DATE)::int AS planned,
              count(*) FILTER (WHERE start_date IS NULL)::int AS undated
         FROM trips ${all.sql}`,
      all.params,
    ),
  ]);

  const pick = (kind: "longest" | "shortest"): TripHighlight | null => {
    const row = extremes.rows.find((r) => r.kind === kind);
    return row ? { name: row.name, slug: row.slug, days: row.days, startDate: row.start } : null;
  };
  const { trips, days } = totals.rows[0];
  return {
    completedTrips: trips,
    daysTravelled: days,
    countriesVisited: countries.rows[0].total,
    averageTripDays: trips > 0 ? Math.round((days / trips) * 10) / 10 : 0,
    longest: pick("longest"),
    shortest: pick("shortest"),
    plannedTrips: upcoming.rows[0].planned,
    undatedTrips: upcoming.rows[0].undated,
  };
}

// Trips and days per year.
// LEARN (two data paths): with no country filter we read the precomputed MATERIALIZED
// VIEW `stats_yearly`: one tiny indexed table instead of aggregating every trip.
// The view cannot know about a country filter, so a filtered request falls back to
// the live aggregate. Same result shape either way. Use a materialized view when
// the aggregate is expensive and "a little stale" is acceptable.
export async function getYearly(country?: string): Promise<YearStat[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(STATS_TAG, TRIPS_TAG);

  if (!country) {
    const { rows } = await getDb().query<YearStat>("SELECT year, trips, days FROM stats_yearly ORDER BY year");
    return rows;
  }
  const where = whereClause({ country });
  const { rows } = await getDb().query<YearStat>(
    `SELECT EXTRACT(YEAR FROM start_date)::int AS year, count(*)::int AS trips, sum(${DAYS})::int AS days
       FROM trips ${where.sql} GROUP BY 1 ORDER BY 1`,
    where.params,
  );
  return rows;
}

// Longest run of consecutive years with at least one trip (country filter applies).
export async function getStreak(country?: string): Promise<Streak | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(STATS_TAG, TRIPS_TAG);
  return longestStreak((await getYearly(country)).map((row) => row.year));
}

// Trips by calendar month (seasonality). Always 12 entries: months without trips
// are 0, because a chart axis must show the gaps too.
export async function getMonthly(filters: StatsFilters): Promise<MonthStat[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(STATS_TAG, TRIPS_TAG);

  const where = whereClause(filters);
  const { rows } = await getDb().query<MonthStat>(
    `SELECT EXTRACT(MONTH FROM start_date)::int AS month, count(*)::int AS trips
       FROM trips ${where.sql} GROUP BY 1`,
    where.params,
  );
  const byMonth = new Map(rows.map((row) => [row.month, row.trips]));
  return Array.from({ length: 12 }, (_, i) => ({ month: i + 1, trips: byMonth.get(i + 1) ?? 0 }));
}

// Most visited countries. The country filter is ignored on purpose: ranking one
// country against itself would be a list of one.
export async function getTopCountries(filters: StatsFilters, limit = 8): Promise<CountryStat[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(STATS_TAG, TRIPS_TAG);

  const where = whereClause({ year: filters.year });
  const { rows } = await getDb().query<CountryStat>(
    // unnest() turns the countries array into one row per country, so a trip through
    // three countries counts once for each. Ties: more days first, then A-Z.
    `SELECT c AS country, count(*)::int AS trips, sum(${DAYS})::int AS days
       FROM trips, unnest(countries) AS c ${where.sql}
      GROUP BY c ORDER BY trips DESC, days DESC, c LIMIT ${Math.trunc(limit)}`,
    where.params,
  );
  return rows;
}

export async function getTopTags(filters: StatsFilters, limit = 8): Promise<TagStat[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(STATS_TAG, TRIPS_TAG);

  const where = whereClause(filters);
  const { rows } = await getDb().query<TagStat>(
    `SELECT g.name, g.slug, count(*)::int AS trips
       FROM trips
       JOIN trip_tags tt ON tt.trip_id = trips.id
       JOIN tags g ON g.id = tt.tag_id
       ${where.sql}
      GROUP BY g.id ORDER BY trips DESC, lower(g.name) LIMIT ${Math.trunc(limit)}`,
    where.params,
  );
  return rows;
}

// What the filter dropdowns offer: only years/countries that actually have data.
export async function getFilterOptions(): Promise<FilterOptions> {
  "use cache";
  cacheLife("hours");
  cacheTag(STATS_TAG, TRIPS_TAG);

  const pool = getDb();
  const [years, countries] = await Promise.all([
    pool.query<{ year: number }>(`SELECT DISTINCT EXTRACT(YEAR FROM start_date)::int AS year FROM trips WHERE ${COMPLETED} ORDER BY 1 DESC`),
    pool.query<{ country: string }>(`SELECT DISTINCT c AS country FROM trips, unnest(countries) AS c WHERE ${COMPLETED} ORDER BY 1`),
  ]);
  return { years: years.rows.map((r) => r.year), countries: countries.rows.map((r) => r.country) };
}
