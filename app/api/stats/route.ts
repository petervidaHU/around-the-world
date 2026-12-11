// GET /api/stats?year=2024&country=Italy  ->  every statistic the page shows, as JSON.
//
// WHO USES THIS? Not the stats page: its Server Components call the same cached
// functions (lib/stats-repo.ts) directly. This is for OUTSIDE consumers: a mobile
// widget, a spreadsheet/BI tool, a script, or a Client Component that wants to
// refetch without a page navigation. The numbers are identical because they come
// from the same functions, so the page and the API can never disagree.
import type { NextRequest } from "next/server";
import { guard, jsonWithEtag, validationError } from "@/lib/api";
import { parseStatsFilters } from "@/lib/stats";
import { getMonthly, getStreak, getSummary, getTopCountries, getTopTags, getYearly } from "@/lib/stats-repo";

export const GET = guard(async (request: NextRequest) => {
  // Same schema as the page's filters, but a bad value is a 400 here (an API client
  // wants to know it made a mistake; a human on a page just gets the unfiltered view).
  const parsed = parseStatsFilters(request.nextUrl.searchParams);
  if (!parsed.success) return validationError(parsed.error, "Invalid query parameters.");
  const filters = parsed.data;

  // Six independent cached reads, in parallel.
  const [summary, streak, yearly, monthly, topCountries, topTags] = await Promise.all([
    getSummary(filters),
    getStreak(filters.country),
    getYearly(filters.country),
    getMonthly(filters),
    getTopCountries(filters),
    getTopTags(filters),
  ]);

  return jsonWithEtag(request, { data: { summary, streak, yearly, monthly, topCountries, topTags }, filters });
});
