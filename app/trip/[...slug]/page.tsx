import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { FigureImage } from "@/components/figure-image";
import { PageSubtitle } from "@/components/page-subtitle";
import { PageTitle } from "@/components/page-title";
import { findTripBySlug } from "@/lib/trips-repo";

type TripPageProps = {
  params: Promise<{ slug: string[] }>;
};

// One query per request, shared by the metadata and the page.
const getTrip = cache(async (slug: string) => {
  await connection();
  return findTripBySlug(slug);
});

function formatDate(iso: string): string {
  if (!iso) return "?";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export async function generateMetadata({ params }: TripPageProps): Promise<Metadata> {
  const { slug } = await params;
  const trip = await getTrip(slug.join("/"));
  return { title: trip ? trip.name : "Trip not found" };
}

function TripSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
      <Link href="/trips" className="text-sm text-zinc-500 hover:underline dark:text-zinc-400">
        ← Back to trips
      </Link>
      <div className="h-9 w-1/2 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-4 w-1/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

// Reads the URL slug. This is the only place that awaits `params`, so the
// rest of the page can render without waiting for it.
async function TripContent({ params }: TripPageProps) {
  const { slug } = await params;
  const trip = await getTrip(slug.join("/"));

  if (!trip) {
    notFound();
  }

  return (
    <article className="flex flex-col gap-6">
      <Link href="/trips" className="text-sm text-zinc-500 hover:underline dark:text-zinc-400">
        ← Back to trips
      </Link>

      <header className="flex flex-col gap-2">
        <PageTitle>{trip.name}</PageTitle>
        {trip.subtitle && <PageSubtitle>{trip.subtitle}</PageSubtitle>}
        {(trip.startDate || trip.endDate) && (
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
          </p>
        )}
      </header>

      {trip.countries && trip.countries.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Countries visited">
          {trip.countries.map((country) => (
            <li
              key={country}
              className="rounded-full border border-black/15 px-3 py-1 text-sm dark:border-white/15"
            >
              {country}
            </li>
          ))}
        </ul>
      )}

      {trip.mainText && (
        <div className="flex max-w-2xl flex-col gap-4 leading-7 text-zinc-800 dark:text-zinc-200">
          {trip.mainText.split("\n\n").map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      )}

      {trip.images && trip.images.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2">
          {trip.images.map((image) => (
            <FigureImage
              key={image.src}
              src={image.src}
              alt={image.alt}
              caption={image.caption}
              width={image.width}
              height={image.height}
            />
          ))}
        </div>
      )}
    </article>
  );
}

export default function TripPage({ params }: TripPageProps) {
  return (
    <Suspense fallback={<TripSkeleton />}>
      <TripContent params={params} />
    </Suspense>
  );
}
