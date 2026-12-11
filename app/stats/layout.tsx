import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSubtitle } from "@/components/page-subtitle";
import { PageTitle } from "@/components/page-title";
import { StatsFilters } from "@/components/stats/stats-filters";
import { getFilterOptions } from "@/lib/stats-repo";

export const metadata: Metadata = { title: "Statistics" };

// Loads the dropdown options (cached) and hands them to the client component.
async function Filters() {
  return <StatsFilters options={await getFilterOptions()} />;
}

// LEARN: PARALLEL ROUTES. A folder named `@summary` or `@charts` is a SLOT, not a URL
// segment: /stats is still the URL. Each slot has its own page.tsx, loading.tsx and
// error.tsx and is handed to this layout as a prop named after the folder, next to the
// implicit `children` (= app/stats/page.tsx).
//
// Why bother? Each slot is an independent unit of rendering:
//   - it STREAMS on its own: the KPI tiles can appear while the charts still load;
//   - it FAILS on its own: if a chart query throws, only @charts shows its error.tsx
//     and the tiles stay on screen;
//   - the layout decides where each one goes, without the slots knowing about each other.
// `LayoutProps<"/stats">` is a generated global type that knows which slots exist.
export default function StatsLayout({ children, summary, charts }: LayoutProps<"/stats">) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <PageTitle>Statistics</PageTitle>
        <PageSubtitle>Derived from your completed trips: where, when and how long.</PageSubtitle>
      </div>

      {/* useSearchParams() inside <StatsFilters> needs a Suspense boundary above it. */}
      <Suspense fallback={<div className="h-12" />}>
        <Filters />
      </Suspense>

      {summary}
      {charts}
      {children}
    </section>
  );
}
