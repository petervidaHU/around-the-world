"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { createTripAction, deleteTripAction, updateTripAction, type ActionResult } from "@/app/trips/actions";
import { EMPTY_TRIP_DRAFT, TRIP_FIELDS, type Trip, type TripDraft } from "@/lib/trips";

const inputClass =
  "w-full rounded-md border border-black/15 bg-white px-2 py-1 text-sm dark:border-white/15 dark:bg-zinc-900";
const buttonClass =
  "rounded-md px-3 py-1 text-sm font-medium transition-colors disabled:opacity-50";

export function TripsManager({ trips }: { trips: Trip[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<TripDraft>(EMPTY_TRIP_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<TripDraft>(EMPTY_TRIP_DRAFT);

  function openAdd() {
    setDraft(EMPTY_TRIP_DRAFT);
    setEditingId(null);
    setAdding(true);
  }

  // Runs a Server Action; the action refreshes `trips` when it succeeds.
  function mutate(action: () => Promise<ActionResult>, onSuccess: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      if (result.ok) onSuccess();
      else setError(result.error);
    });
  }

  function saveNew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutate(() => createTripAction(draft), () => setAdding(false));
  }

  function startEdit(trip: Trip) {
    setEditDraft({
      name: trip.name,
      destination: trip.destination,
      startDate: trip.startDate,
      endDate: trip.endDate,
      notes: trip.notes,
    });
    setAdding(false);
    setEditingId(trip.id);
  }

  function saveEdit(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    mutate(() => updateTripAction(id, editDraft), () => setEditingId(null));
  }

  function remove(id: string) {
    if (!window.confirm("Delete this trip?")) return;
    mutate(() => deleteTripAction(id), () => setEditingId((current) => (current === id ? null : current)));
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <button
          type="button"
          onClick={openAdd}
          className={`${buttonClass} bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900`}
        >
          Add new
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {adding && (
        <form
          onSubmit={saveNew}
          className="grid gap-3 rounded-lg border border-black/10 p-4 sm:grid-cols-2 dark:border-white/10"
        >
          {TRIP_FIELDS.map((field) => (
            <label key={field.key} className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">{field.label}</span>
              <input
                type={field.type}
                required={field.key === "name"}
                value={draft[field.key]}
                onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
                className={inputClass}
              />
            </label>
          ))}
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={pending} className={`${buttonClass} bg-emerald-600 text-white hover:bg-emerald-700`}>
              Save
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className={`${buttonClass} border border-black/15 dark:border-white/15`}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-lg border border-black/10 dark:border-white/10">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-zinc-50 text-zinc-600 dark:bg-zinc-900/60 dark:text-zinc-400">
            <tr>
              {TRIP_FIELDS.map((field) => (
                <th key={field.key} className="px-3 py-2 font-medium">
                  {field.label}
                </th>
              ))}
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10 dark:divide-white/10">
            {trips.length === 0 && (
              <tr>
                <td colSpan={TRIP_FIELDS.length + 1} className="px-3 py-6 text-center text-zinc-500">
                  No trips yet.
                </td>
              </tr>
            )}
            {trips.map((trip) =>
              editingId === trip.id ? (
                <tr key={trip.id}>
                  <td colSpan={TRIP_FIELDS.length + 1} className="p-0">
                    <form
                      onSubmit={(e) => saveEdit(e, trip.id)}
                      className="grid gap-3 bg-amber-50/60 p-3 sm:grid-cols-2 lg:grid-cols-6 dark:bg-amber-950/20"
                    >
                      {TRIP_FIELDS.map((field) => (
                        <label key={field.key} className="flex flex-col gap-1">
                          <span className="text-xs text-zinc-500">{field.label}</span>
                          <input
                            type={field.type}
                            required={field.key === "name"}
                            value={editDraft[field.key]}
                            onChange={(e) => setEditDraft({ ...editDraft, [field.key]: e.target.value })}
                            className={inputClass}
                          />
                        </label>
                      ))}
                      <div className="flex items-end gap-2 lg:col-span-1">
                        <button type="submit" disabled={pending} className={`${buttonClass} bg-emerald-600 text-white hover:bg-emerald-700`}>
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className={`${buttonClass} border border-black/15 dark:border-white/15`}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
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
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(trip)}
                        disabled={adding}
                        className={`${buttonClass} border border-black/15 hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(trip.id)}
                        disabled={pending}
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
