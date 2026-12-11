import type { Tag } from "./tags";

export type TripImage = {
  id?: string; // set for uploaded images (row in trip_images); absent for static ones
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

// Everything the add/edit form can change.
export type TripDraft = {
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  notes: string;
  subtitle: string;
  mainText: string;
  countries: string[];
  tags: string[]; // tag NAMES typed in the form; created on the fly when new
};

// Full trip. `slug` is used in the URL (/trip/<slug>). Empty strings / arrays
// mean "not set" so the UI never has to check for undefined.
// On a saved trip `tags` are full records (id + slug), not just names.
export type Trip = Omit<TripDraft, "tags"> & {
  id: string;
  slug: string;
  tags: Tag[];
  images?: TripImage[];
};

// The columns the trips table shows, in order.
export type TableFieldKey = "name" | "destination" | "startDate" | "endDate" | "notes";
export const TRIP_FIELDS: { key: TableFieldKey; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "destination", label: "Destination" },
  { key: "startDate", label: "Start date" },
  { key: "endDate", label: "End date" },
  { key: "notes", label: "Notes" },
];

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
