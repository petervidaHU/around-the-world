"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
// LEARN: `useFormStatus` (react-dom) reports whether the PARENT <form> is
// submitting. It only works in a component rendered INSIDE the form, which is
// why the submit button below is its own component.
import { useFormStatus } from "react-dom";
import { removeTripImageAction } from "@/app/trips/actions";
import type { FormState } from "@/lib/trip-schema";
import type { Trip } from "@/lib/trips";

const inputClass =
  "w-full rounded-md border border-black/15 bg-white px-2 py-1 text-sm dark:border-white/15 dark:bg-zinc-900";
const buttonClass = "rounded-md px-3 py-1 text-sm font-medium transition-colors disabled:opacity-50";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus(); // true from submit until the action finishes
  return (
    <button type="submit" disabled={pending} className={`${buttonClass} bg-emerald-600 text-white hover:bg-emerald-700`}>
      {pending ? "Saving…" : label}
    </button>
  );
}

type Values = Record<string, string>;

export function tripToValues(trip: Trip): Values {
  return {
    name: trip.name,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    notes: trip.notes,
    subtitle: trip.subtitle,
    mainText: trip.mainText,
    countries: trip.countries.join(", "),
    tags: trip.tags.map((tag) => tag.name).join(", "),
  };
}

type TripFormProps = {
  // A Server Action with the (prevState, formData) signature. For edits the
  // caller passes `updateTripAction.bind(null, id)`.
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial?: Values;
  trip?: Trip; // present when editing: enables the image list
  submitLabel: string;
  onSuccess?: () => void;
  onCancel: () => void;
  // Called synchronously at submit so the list can update before the server answers.
  onOptimistic?: (values: Values) => void;
};

export function TripForm({ action, initial = {}, trip, submitLabel, onSuccess, onCancel, onOptimistic }: TripFormProps) {
  // LEARN: `useActionState(action, initialState)` returns
  //   [state, formAction, isPending]
  // `state` is whatever the action last returned; `formAction` is what you hand
  // to <form action>. React runs it inside a transition, so the UI stays
  // responsive, and it calls the Server Action with (previousState, formData).
  const [state, formAction] = useActionState(action, { status: "idle" } as FormState);
  const [imageError, setImageError] = useState<string | null>(null);
  const [removing, startRemoving] = useTransition();

  useEffect(() => {
    if (state.status === "success") onSuccess?.();
  }, [state, onSuccess]);

  // LEARN: React RESETS uncontrolled forms after an action finishes. Fields are
  // therefore filled from `defaultValue`, taken from the values the server
  // echoed back on error (so nothing the user typed is lost), else the initial ones.
  const echoed = state.status === "error" ? state.values : undefined;
  const fieldErrors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const value = (key: string) => echoed?.[key] ?? initial[key] ?? "";

  function field(name: string, label: string, type = "text", extra?: { required?: boolean; wide?: boolean }) {
    const errors = fieldErrors[name];
    return (
      <label className={`flex flex-col gap-1 text-sm ${extra?.wide ? "sm:col-span-2" : ""}`}>
        <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
        <input
          name={name}
          type={type}
          required={extra?.required}
          defaultValue={value(name)}
          aria-invalid={errors ? true : undefined}
          className={inputClass}
        />
        {errors && <span className="text-xs text-red-600 dark:text-red-400">{errors.join(" ")}</span>}
      </label>
    );
  }

  function removeImage(imageId: string) {
    if (!trip) return;
    setImageError(null);
    startRemoving(async () => {
      const result = await removeTripImageAction(trip.id, imageId).catch(() => ({
        ok: false as const,
        error: "Could not reach the server.",
      }));
      if (!result.ok) setImageError(result.error);
    });
  }

  return (
    <form
      // A wrapper lets us do client work (optimistic update) and then hand the
      // FormData to the real action. Passing `formAction` directly also works
      // and is what keeps the form functional before hydration.
      action={(formData) => {
        onOptimistic?.(Object.fromEntries([...formData].filter(([, v]) => typeof v === "string")) as Values);
        formAction(formData);
      }}
      className="grid gap-3 rounded-lg border border-black/10 p-4 sm:grid-cols-2 dark:border-white/10"
    >
      {field("name", "Name", "text", { required: true })}
      {field("destination", "Destination")}
      {field("startDate", "Start date", "date")}
      {field("endDate", "End date", "date")}
      {field("subtitle", "Subtitle", "text", { wide: true })}
      {field("countries", "Countries (comma separated)", "text", { wide: true })}
      {/* New tag names are created automatically; existing ones are matched by name. */}
      {field("tags", "Tags (comma separated, e.g. beach, family)", "text", { wide: true })}
      {field("notes", "Notes", "text", { wide: true })}

      <label className="flex flex-col gap-1 text-sm sm:col-span-2">
        <span className="text-zinc-600 dark:text-zinc-400">Story</span>
        <textarea
          name="mainText"
          rows={4}
          defaultValue={value("mainText")}
          className={inputClass}
        />
        {fieldErrors.mainText && <span className="text-xs text-red-600">{fieldErrors.mainText.join(" ")}</span>}
      </label>

      {trip?.images && trip.images.length > 0 && (
        <ul className="flex flex-wrap gap-3 sm:col-span-2" aria-label="Current images">
          {trip.images.map((image) => (
            <li key={image.src} className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              {/* A plain <img>: this is a tiny preview of our own uploaded bytes. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.src} alt={image.alt} className="h-10 w-10 rounded object-cover" />
              <span>{image.caption || image.alt || "Image"}</span>
              {image.id && (
                <button
                  type="button"
                  disabled={removing}
                  onClick={() => removeImage(image.id!)}
                  className="text-red-600 hover:underline disabled:opacity-50"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {imageError && <p className="text-xs text-red-600 sm:col-span-2">{imageError}</p>}

      {/* LEARN: a file input inside a <form action={serverAction}> arrives in the
          Server Action as a `File` inside FormData; no manual upload code. */}
      <label className="flex flex-col gap-1 text-sm sm:col-span-2">
        <span className="text-zinc-600 dark:text-zinc-400">Add an image (JPEG, PNG, WebP or GIF, up to 5 MB)</span>
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className={inputClass} />
      </label>
      {field("imageAlt", "Image description (alt text)")}
      {field("imageCaption", "Image caption")}

      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600 sm:col-span-2 dark:text-red-400">
          {state.message}
        </p>
      )}

      <div className="flex gap-2 sm:col-span-2">
        <SubmitButton label={submitLabel} />
        <button type="button" onClick={onCancel} className={`${buttonClass} border border-black/15 dark:border-white/15`}>
          Cancel
        </button>
      </div>
    </form>
  );
}
