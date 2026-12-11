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
