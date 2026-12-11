import Link from "next/link";
import { StatTile } from "@/components/stats/stat-tile";
import { filtersFromQuery } from "@/lib/stats";
import { getStreak, getSummary } from "@/lib/stats-repo";

// LEARN: a slot's page.tsx receives the same props as any page, including
// `searchParams` (a Promise). Reading it is what makes this slot DYNAMIC (the URL
// query is only known at request time). The cached functions below never read the
// URL themselves: we pass the already-validated filters in as arguments, which also
// makes them part of each cache key (one entry per filter combination).
export default async function SummarySlot({ searchParams }: PageProps<"/stats">) {
  const filters = filtersFromQuery(await searchParams);

  // Independent reads in parallel: total time = the slowest, not the sum.
  const [summary, streak] = await Promise.all([getSummary(filters), getStreak(filters.country)]);

  if (summary.completedTrips === 0) {
    return (
      <p className="rounded-lg border border-dashed border-black/15 p-6 text-sm text-zinc-500 dark:border-white/15">
        No completed trips match these filters.
      </p>
    );
  }

  const upcoming = [
    summary.plannedTrips > 0 && `${summary.plannedTrips} planned`,
    summary.undatedTrips > 0 && `${summary.undatedTrips} without dates`,
  ].filter(Boolean);

  return (
    // A KPI row of stat tiles: the right form for a handful of single numbers.
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatTile label="Completed trips" value={summary.completedTrips} note={upcoming.length > 0 ? `plus ${upcoming.join(", ")}` : undefined} />
      <StatTile label="Days travelled" value={summary.daysTravelled.toLocaleString("en-GB")} note={`${summary.averageTripDays} days per trip on average`} />
      <StatTile label="Countries visited" value={summary.countriesVisited} />
      <StatTile
        label="Longest streak"
        value={streak ? `${streak.years} ${streak.years === 1 ? "year" : "years"}` : "–"}
        note={streak && streak.years > 1 ? `${streak.from}–${streak.to}, a trip every year` : "consecutive years with a trip"}
      />
      {summary.longest && (
        <StatTile
          label="Longest trip"
          value={`${summary.longest.days} days`}
          note={<Link href={`/trip/${summary.longest.slug}`} className="hover:underline">{summary.longest.name}</Link>}
        />
      )}
      {summary.shortest && (
        <StatTile
          label="Shortest trip"
          value={`${summary.shortest.days} ${summary.shortest.days === 1 ? "day" : "days"}`}
          note={<Link href={`/trip/${summary.shortest.slug}`} className="hover:underline">{summary.shortest.name}</Link>}
        />
      )}
    </div>
  );
}
