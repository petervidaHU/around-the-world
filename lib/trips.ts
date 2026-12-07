export type Trip = {
  id: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  notes: string;
};

export type TripDraft = Omit<Trip, "id">;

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

export const SEED_TRIPS: Trip[] = [
  {
    id: "seed-1",
    name: "Summer road trip",
    destination: "Portugal",
    startDate: "2024-07-01",
    endDate: "2024-07-14",
    notes: "Coast drive from Lisbon to Porto",
  },
  {
    id: "seed-2",
    name: "City break",
    destination: "Kyoto, Japan",
    startDate: "2025-04-03",
    endDate: "2025-04-10",
    notes: "Cherry blossom season",
  },
];
