import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { FigureImage } from "@/components/figure-image";
import { PageSubtitle } from "@/components/page-subtitle";
import { PageTitle } from "@/components/page-title";
import { findTripBySlug, listTripSlugs } from "@/lib/trips-repo";

type TripPageProps = {
  params: Promise<{ slug: string[] }>;
};

// LEARN: `generateStaticParams` tells Next.js which URLs to prerender at build
// time. For a catch-all `[...slug]` each entry is `{ slug: string[] }`, an
// ARRAY of segments (ours always has one).
// With Cache Components it must return AT LEAST ONE entry (an empty array is a
// build error), because Next.js uses a sample to verify the route doesn't read
// cookies()/headers() outside Suspense. Trips created later are not in this
// list: they render on first visit (inside the <Suspense> below), are cached,
// and are then served like any prerendered page.
export async function generateStaticParams() {
  const slugs = await listTripSlugs();
  return slugs.map((slug) => ({ slug: [slug] }));
}

// LEARN: the old `cache(() => connection() ...)` wrapper is gone. `findTripBySlug`
// is itself cached, so calling it from both `generateMetadata` and the page runs
// the query once and shares the result; no per-request dedupe helper needed.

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
  const trip = await findTripBySlug(slug[0]);
  if (!trip) return { title: "Trip not found" };
  // LEARN: `openGraph.images` is what chat apps and social networks fetch to draw a
  // link preview. We point it at the Route Handler from Phase 3 that renders a
  // card with `ImageResponse`. The URL is relative; Next.js makes it absolute with
  // `metadataBase` (set in the root layout).
  return {
    title: trip.name,
    description: trip.subtitle || trip.notes || undefined,
    openGraph: {
      title: trip.name,
      description: trip.subtitle || trip.notes || undefined,
      images: [{ url: `/api/trips/${trip.slug}/og`, width: 1200, height: 630, alt: trip.name }],
    },
  };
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

  // LEARN: `[...slug]` also matches /trip/a/b/c. Our slugs have ONE segment, so
  // extra segments are a mistyped or legacy URL. `permanentRedirect` answers 308
  // ("moved for good") so browsers and search engines remember the canonical URL;
  // `redirect` would be a 307 (temporary). Both throw, like `notFound()` below.
  if (slug.length > 1) permanentRedirect(`/trip/${slug[0]}`);

  const trip = await findTripBySlug(slug[0]);

  // LEARN: `notFound()` throws, stops rendering and shows the closest
  // not-found.tsx. Unlike a redirect, the URL stays and the page is "missing".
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

      {trip.tags.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Tags">
          {trip.tags.map((tag) => (
            <li key={tag.id}>
              <Link
                href={`/trips?tag=${encodeURIComponent(tag.slug)}`}
                className="rounded-full bg-zinc-100 px-3 py-1 text-sm hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
              >
                #{tag.name}
              </Link>
            </li>
          ))}
        </ul>
      )}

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
