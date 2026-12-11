import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { FigureImage } from "@/components/figure-image";
import { PageSubtitle } from "@/components/page-subtitle";
import { PageTitle } from "@/components/page-title";
import { TripsManager } from "@/components/trips/trips-manager";
import { listTrips } from "@/lib/trips-repo";

export const metadata: Metadata = { title: "Trips" };

async function Trips() {
  await connection(); // read the database per request, not at build time
  return <TripsManager trips={await listTrips()} />;
}

export default function TripsPage() {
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
        <Trips />
      </Suspense>
    </section>
  );
}
