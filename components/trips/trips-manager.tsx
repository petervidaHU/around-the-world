"use client";

import { useCallback, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { createTripAction, deleteTripAction, updateTripAction } from "@/app/trips/actions";
import { TripForm, tripToValues } from "@/components/trips/trip-form";
import type { TagWithCount } from "@/lib/tags";
import { slugify, TRIP_FIELDS, type Trip } from "@/lib/trips";

const buttonClass = "rounded-md px-3 py-1 text-sm font-medium transition-colors disabled:opacity-50";

// What an optimistic change looks like before the server confirms it.
type Change = { type: "delete"; id: string } | { type: "update"; id: string; values: Record<string, string> };

// LEARN: the reducer must be PURE: it receives the current list and a change
// and returns the list to show meanwhile. React discards this optimistic list
// and falls back to the real `trips` prop when the action settles, so a failed
// save rolls back on its own with no extra code.
function applyChange(trips: Trip[], change: Change): Trip[] {
  if (change.type === "delete") return trips.filter((trip) => trip.id !== change.id);
  return trips.map((trip) =>
    trip.id === change.id
      ? {
          ...trip,
          name: change.values.name ?? trip.name,
          destination: change.values.destination ?? trip.destination,
          startDate: change.values.startDate ?? trip.startDate,
          endDate: change.values.endDate ?? trip.endDate,
          notes: change.values.notes ?? trip.notes,
          // Optimistic tags only know names; the real ids arrive with the server data.
          tags:
            change.values.tags === undefined
              ? trip.tags
              : change.values.tags
                  .split(",")
                  .map((name) => name.trim())
                  .filter(Boolean)
                  .map((name) => ({ id: name, name, slug: slugify(name) })),
        }
      : trip,
  );
}

function TagChip({ name, slug, active }: { name: string; slug: string; active?: boolean }) {
  return (
    <Link
      href={`/trips?tag=${encodeURIComponent(slug)}`}
      className={`rounded-full border px-2 py-0.5 text-xs ${
        active
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
          : "border-black/15 hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
      }`}
    >
      {name}
    </Link>
  );
}

export function TripsManager({
  trips,
  allTags,
  activeTag,
}: {
  trips: Trip[];
  allTags: TagWithCount[];
  activeTag?: string;
}) {
  // LEARN: `useOptimistic(realState, reducer)` returns [shownState, addOptimistic].
  // `addOptimistic` must be called inside a transition / Action.
  const [optimisticTrips, addOptimistic] = useOptimistic(trips, applyChange);
  const [deleting, startDeleting] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const closeAdd = useCallback(() => setAdding(false), []);
  const closeEdit = useCallback(() => setEditingId(null), []);

  function remove(id: string) {
    if (!window.confirm("Delete this trip?")) return;
    setError(null);
    startDeleting(async () => {
      addOptimistic({ type: "delete", id }); // the row disappears immediately
      const result = await deleteTripAction(id).catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      if (!result.ok) setError(result.error); // the row reappears: the real list still has it
      else setEditingId((current) => (current === id ? null : current));
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setAdding(true);
          }}
          className={`${buttonClass} bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900`}
        >
          Add new
        </button>
      </div>

      {/* Filter bar: plain links. The filter lives in the URL (?tag=slug), so it
          can be bookmarked, shared and used with the back button. */}
      {allTags.length > 0 && (
        <nav aria-label="Filter by tag" className="flex flex-wrap items-center gap-2">
          <Link
            href="/trips"
            className={`rounded-full border px-2 py-0.5 text-xs ${
              activeTag ? "border-black/15 dark:border-white/15" : "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
            }`}
          >
            All
          </Link>
          {allTags.map((tag) => (
            <TagChip key={tag.id} name={`${tag.name} (${tag.tripCount})`} slug={tag.slug} active={tag.slug === activeTag} />
          ))}
        </nav>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {/* Creating redirects to the new trip's page (see createTripAction), so no
          optimistic row is needed here: the user leaves this page on success. */}
      {adding && <TripForm action={createTripAction} submitLabel="Save" onCancel={closeAdd} />}

      <div className="overflow-x-auto rounded-lg border border-black/10 dark:border-white/10">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-zinc-50 text-zinc-600 dark:bg-zinc-900/60 dark:text-zinc-400">
            <tr>
              {TRIP_FIELDS.map((field) => (
                <th key={field.key} className="px-3 py-2 font-medium">
                  {field.label}
                </th>
              ))}
              <th className="px-3 py-2 font-medium">Tags</th>
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10 dark:divide-white/10">
            {optimisticTrips.length === 0 && (
              <tr>
                <td colSpan={TRIP_FIELDS.length + 2} className="px-3 py-6 text-center text-zinc-500">
                  {activeTag ? "No trips with this tag." : "No trips yet."}
                </td>
              </tr>
            )}
            {optimisticTrips.map((trip) =>
              editingId === trip.id ? (
                <tr key={trip.id}>
                  <td colSpan={TRIP_FIELDS.length + 2} className="bg-amber-50/60 p-3 dark:bg-amber-950/20">
                    <TripForm
                      // `.bind(null, id)` pre-fills the first argument; useActionState
                      // then supplies (prevState, formData).
                      action={updateTripAction.bind(null, trip.id)}
                      initial={tripToValues(trip)}
                      trip={trip}
                      submitLabel="Save"
                      onSuccess={closeEdit}
                      onCancel={closeEdit}
                      onOptimistic={(values) => addOptimistic({ type: "update", id: trip.id, values })}
                    />
                  </td>
                </tr>
              ) : (
                <tr key={trip.id} className="align-top">
                  <td className="px-3 py-2 font-medium">
                    <Link href={`/trip/${trip.slug}`} className="hover:underline">
                      {trip.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{trip.destination}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{trip.startDate}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{trip.endDate}</td>
                  <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{trip.notes}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {trip.tags.map((tag) => (
                        <TagChip key={tag.id} name={tag.name} slug={tag.slug} active={tag.slug === activeTag} />
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAdding(false);
                          setEditingId(trip.id);
                        }}
                        disabled={adding}
                        className={`${buttonClass} border border-black/15 hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(trip.id)}
                        disabled={deleting}
                        className={`${buttonClass} bg-red-600 text-white hover:bg-red-700`}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
