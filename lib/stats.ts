// Shared (client + server) types for the statistics feature. No server code here.
import { z } from "zod";

// Filters of the stats page and of GET /api/stats. Both read the same URL query
// (?year=2024&country=Italy), validated by this one schema.
export const statsFilterSchema = z.object({
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  country: z.string().trim().min(1).max(80).optional(),
});
export type StatsFilters = z.infer<typeof statsFilterSchema>;

// Reads filters from a URL query. Empty values count as "not set".
export function parseStatsFilters(query: Record<string, string | string[] | undefined> | URLSearchParams) {
  const entries = query instanceof URLSearchParams ? [...query.entries()] : Object.entries(query);
  const clean = Object.fromEntries(
    entries.filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== ""),
  );
  return statsFilterSchema.safeParse(clean);
}

export type TripHighlight = { name: string; slug: string; days: number; startDate: string };
export type Streak = { years: number; from: number; to: number };

export type StatsSummary = {
  completedTrips: number;
  daysTravelled: number;
  countriesVisited: number;
  averageTripDays: number; // one decimal
  longest: TripHighlight | null;
  shortest: TripHighlight | null;
  plannedTrips: number; // start date still in the future
  undatedTrips: number; // no dates at all
};

export type YearStat = { year: number; trips: number; days: number };
export type MonthStat = { month: number; trips: number }; // month 1-12
export type CountryStat = { country: string; trips: number; days: number };
export type TagStat = { name: string; slug: string; trips: number };
export type FilterOptions = { years: number[]; countries: string[] };

// Longest run of consecutive calendar years that each have at least one trip.
export function longestStreak(years: number[]): Streak | null {
  const sorted = [...new Set(years)].sort((a, b) => a - b);
  let best: Streak | null = null;
  let runStart = 0;
  for (let i = 0; i < sorted.length; i++) {
    const runEnds = i === sorted.length - 1 || sorted[i + 1] !== sorted[i] + 1;
    if (runEnds) {
      const length = i - runStart + 1;
      if (!best || length > best.years) best = { years: length, from: sorted[runStart], to: sorted[i] };
      runStart = i + 1;
    }
  }
  return best;
}

// For PAGES: a bad value in the URL (?year=abc) is ignored instead of showing an
// error screen. (The API answers 400 instead; see app/api/stats/route.ts.)
export function filtersFromQuery(query: Record<string, string | string[] | undefined>): StatsFilters {
  const parsed = parseStatsFilters(query);
  return parsed.success ? parsed.data : {};
}
