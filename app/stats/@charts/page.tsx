import { Suspense } from "react";
import { ChartCard, ChartSkeleton } from "@/components/stats/chart-card";
import { ColumnChart } from "@/components/stats/column-chart";
import { RankedBars } from "@/components/stats/ranked-bars";
import { filtersFromQuery, type StatsFilters } from "@/lib/stats";
import { getMonthly, getTopCountries, getTopTags, getYearly } from "@/lib/stats-repo";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// ---- One async Server Component per widget ---------------------------------
// LEARN: each widget awaits ITS OWN data. Wrapped in its own <Suspense> below, the
// browser gets the page shell immediately and every chart streams in the moment its
// query resolves; one slow chart never blocks the others.

async function YearlyChart({ filters }: { filters: StatsFilters }) {
  // The yearly chart ignores the YEAR filter on purpose: it is the context in which
  // the selected year is highlighted (emphasis: one bar in the accent hue, rest gray).
  const years = await getYearly(filters.country);
  if (years.length === 0) return null;
  return (
    <ChartCard
      title="Trips per year"
      caveat="Completed trips, counted in the year they started."
      table={{ headers: ["Year", "Trips", "Days"], rows: years.map((y) => [y.year, y.trips, y.days]) }}
    >
      <ColumnChart
        ariaLabel={`Trips per year, from ${years[0].year} to ${years[years.length - 1].year}`}
        data={years.map((y) => ({
          label: String(y.year),
          value: y.trips,
          tooltip: `${y.year}: ${plural(y.trips, "trip")}, ${plural(y.days, "day")}`,
          muted: filters.year !== undefined && filters.year !== y.year,
        }))}
      />
    </ChartCard>
  );
}

async function MonthlyChart({ filters }: { filters: StatsFilters }) {
  const months = await getMonthly(filters);
  return (
    <ChartCard
      title="Trips by start month"
      caveat="All matching years combined: shows when you tend to travel."
      table={{ headers: ["Month", "Trips"], rows: months.map((m) => [MONTHS[m.month - 1], m.trips]) }}
    >
      <ColumnChart
        ariaLabel="Trips by start month, January to December"
        data={months.map((m) => ({
          label: MONTHS[m.month - 1],
          value: m.trips,
          tooltip: `${MONTHS[m.month - 1]}: ${plural(m.trips, "trip")}`,
        }))}
      />
    </ChartCard>
  );
}

async function CountriesChart({ filters }: { filters: StatsFilters }) {
  const countries = await getTopCountries(filters);
  if (countries.length === 0) return null;
  return (
    <ChartCard
      title="Most visited countries"
      caveat="Trips per country; a trip through several countries counts for each. Ignores the country filter."
      table={{ headers: ["Country", "Trips", "Days"], rows: countries.map((c) => [c.country, c.trips, c.days]) }}
    >
      <RankedBars
        ariaLabel="Most visited countries by number of trips"
        items={countries.map((c) => ({
          key: c.country,
          label: c.country,
          value: c.trips,
          tooltip: `${c.country}: ${plural(c.trips, "trip")}, ${plural(c.days, "day")}`,
        }))}
      />
    </ChartCard>
  );
}

async function TagsChart({ filters }: { filters: StatsFilters }) {
  const tags = await getTopTags(filters);
  if (tags.length === 0) return null;
  return (
    <ChartCard
      title="Most used tags"
      caveat="Completed trips carrying each tag."
      table={{ headers: ["Tag", "Trips"], rows: tags.map((t) => [t.name, t.trips]) }}
    >
      <RankedBars
        ariaLabel="Most used tags by number of trips"
        items={tags.map((t) => ({ key: t.slug, label: t.name, value: t.trips, tooltip: `${t.name}: ${plural(t.trips, "trip")}` }))}
      />
    </ChartCard>
  );
}

export default async function ChartsSlot({ searchParams }: PageProps<"/stats">) {
  const filters = filtersFromQuery(await searchParams);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Suspense fallback={<ChartSkeleton label="yearly chart" />}>
        <YearlyChart filters={filters} />
      </Suspense>
      <Suspense fallback={<ChartSkeleton label="monthly chart" />}>
        <MonthlyChart filters={filters} />
      </Suspense>
      <Suspense fallback={<ChartSkeleton label="countries chart" />}>
        <CountriesChart filters={filters} />
      </Suspense>
      <Suspense fallback={<ChartSkeleton label="tags chart" />}>
        <TagsChart filters={filters} />
      </Suspense>
    </div>
  );
}
