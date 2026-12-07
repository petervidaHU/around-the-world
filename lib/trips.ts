export type TripImage = {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

// Fields the table edits directly.
export type TripDraft = {
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  notes: string;
};

// Full trip. `slug` is used in the URL (/trip/<slug>); the optional fields
// are only shown on the trip detail page.
export type Trip = TripDraft & {
  id: string;
  slug: string;
  subtitle?: string;
  mainText?: string;
  countries?: string[];
  images?: TripImage[];
};

export const EMPTY_TRIP_DRAFT: TripDraft = {
  name: "",
  destination: "",
  startDate: "",
  endDate: "",
  notes: "",
};

export const TRIP_FIELDS: { key: keyof TripDraft; label: string; type: "text" | "date" }[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "destination", label: "Destination", type: "text" },
  { key: "startDate", label: "Start date", type: "date" },
  { key: "endDate", label: "End date", type: "date" },
  { key: "notes", label: "Notes", type: "text" },
];

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const SEED_TRIPS: Trip[] = [
  {
    id: "seed-1",
    slug: "summer-road-trip-portugal",
    name: "Summer road trip",
    destination: "Portugal",
    startDate: "2024-07-01",
    endDate: "2024-07-14",
    notes: "Coast drive from Lisbon to Porto",
    subtitle: "Two weeks along the Atlantic coast",
    mainText:
      "We started in Lisbon, rented a small car and followed the coast north.\n\nThe highlights were the cliffs near Sagres, the sunsets in Nazaré and the pastel de nata in every town.",
    countries: ["Portugal", "Spain"],
    images: [
      {
        src: "/globe.svg",
        alt: "Illustration of a globe",
        caption: "Placeholder image from the route.",
        width: 200,
        height: 200,
      },
    ],
  },
  {
    id: "seed-2",
    slug: "city-break-kyoto",
    name: "City break",
    destination: "Kyoto, Japan",
    startDate: "2025-04-03",
    endDate: "2025-04-10",
    notes: "Cherry blossom season",
  },
];

export function getTripBySlug(slug: string): Trip | undefined {
  return SEED_TRIPS.find((trip) => trip.slug === slug);
}

export function getAllTripSlugs(): string[] {
  return SEED_TRIPS.map((trip) => trip.slug);
}
