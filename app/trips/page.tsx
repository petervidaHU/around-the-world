import type { Metadata } from "next";
import { FigureImage } from "@/components/figure-image";
import { PageSubtitle } from "@/components/page-subtitle";
import { PageTitle } from "@/components/page-title";
import { TripsManager } from "@/components/trips/trips-manager";

export const metadata: Metadata = { title: "Trips" };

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
      <TripsManager />
    </section>
  );
}
