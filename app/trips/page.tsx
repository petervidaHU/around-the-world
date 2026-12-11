import type { Metadata } from "next";
import { Suspense } from "react";
import { FigureImage } from "@/components/figure-image";
import { PageSubtitle } from "@/components/page-subtitle";
import { PageTitle } from "@/components/page-title";
import { TripsManager } from "@/components/trips/trips-manager";
import { listTags } from "@/lib/tags-repo";
import { listTrips } from "@/lib/trips-repo";

export const metadata: Metadata = { title: "Trips" };

// LEARN: `searchParams` is a REQUEST-TIME value (the URL query), so reading it
// makes this component dynamic: that is why it sits inside <Suspense>, and why
// the static shell (title, image, fallback) is still prerendered. The cached
// functions never read it themselves; we pass the value in as an argument,
// which also makes it part of their cache key (one entry per tag).
async function Trips({ searchParams }: { searchParams: PageProps<"/trips">["searchParams"] }) {
  const { tag } = await searchParams;
  // A query value can be a string, an array (?tag=a&tag=b) or missing: normalise.
  const activeTag = typeof tag === "string" && tag ? tag : undefined;
  // Independent reads run in parallel instead of one after the other.
  const [trips, allTags] = await Promise.all([listTrips(activeTag), listTags()]);
  return <TripsManager trips={trips} allTags={allTags} activeTag={activeTag} />;
}

export default function TripsPage({ searchParams }: PageProps<"/trips">) {
  return (
    <section className="flex flex-col gap-6">
      <PageTitle>Trips</PageTitle>
      <PageSubtitle>Every trip you have logged, with dates and notes.</PageSubtitle>
      <FigureImage
        src="/globe.svg"
        alt="Illustration of a globe"
        caption="Placeholder image: trips will be shown on the map later."
        width={200}
        height={200}
      />
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading trips…</p>}>
        <Trips searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
