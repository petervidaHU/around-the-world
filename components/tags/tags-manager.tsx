"use client";

import { useActionState, useCallback, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { createTagAction, deleteTagAction, renameTagAction } from "@/app/tags/actions";
import type { FormState } from "@/lib/trip-schema";
import type { TagWithCount } from "@/lib/tags";

const inputClass =
  "rounded-md border border-black/15 bg-white px-2 py-1 text-sm dark:border-white/15 dark:bg-zinc-900";
const buttonClass = "rounded-md px-3 py-1 text-sm font-medium transition-colors disabled:opacity-50";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${buttonClass} bg-emerald-600 text-white hover:bg-emerald-700`}>
      {pending ? "Saving…" : label}
    </button>
  );
}

// One name input + submit, used for both "new tag" and "rename tag".
function NameForm({
  action,
  initial = "",
  label,
  onSuccess,
  onCancel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial?: string;
  label: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}) {
  const [state, formAction] = useActionState(action, { status: "idle" } as FormState);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset(); // clear the "new tag" input after adding
      onSuccess?.();
    }
  }, [state, onSuccess]);

  const echoed = state.status === "error" ? state.values?.name : undefined;
  const error = state.status === "error" ? (state.fieldErrors?.name?.join(" ") ?? state.message) : null;
  return (
    <form ref={formRef} action={formAction} className="flex flex-wrap items-start gap-2">
      <div className="flex flex-col gap-1">
        <input
          name="name"
          required
          maxLength={60}
          aria-label="Tag name"
          aria-invalid={error ? true : undefined}
          defaultValue={echoed ?? initial}
          className={inputClass}
        />
        {error && <span role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</span>}
      </div>
      <Submit label={label} />
      {onCancel && (
        <button type="button" onClick={onCancel} className={`${buttonClass} border border-black/15 dark:border-white/15`}>
          Cancel
        </button>
      )}
    </form>
  );
}

export function TagsManager({ tags }: { tags: TagWithCount[] }) {
  // Deleting hides the row immediately; a failure restores it automatically.
  const [shown, hideTag] = useOptimistic(tags, (list, id: string) => list.filter((tag) => tag.id !== id));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDeleting] = useTransition();
  const closeEdit = useCallback(() => setEditingId(null), []);

  function remove(tag: TagWithCount) {
    const warning = tag.tripCount > 0 ? ` It will be removed from ${tag.tripCount} trip(s).` : "";
    if (!window.confirm(`Delete the tag "${tag.name}"?${warning}`)) return;
    setError(null);
    startDeleting(async () => {
      hideTag(tag.id);
      const result = await deleteTagAction(tag.id).catch(() => ({ ok: false as const, error: "Could not reach the server." }));
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">New tag</span>
        <NameForm action={createTagAction} label="Add" />
      </div>

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <ul className="divide-y divide-black/10 rounded-lg border border-black/10 dark:divide-white/10 dark:border-white/10">
        {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-zinc-500">No tags yet.</li>}
        {shown.map((tag) => (
          <li key={tag.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
            {editingId === tag.id ? (
              <NameForm
                action={renameTagAction.bind(null, tag.id)}
                initial={tag.name}
                label="Save"
                onSuccess={closeEdit}
                onCancel={closeEdit}
              />
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-black/15 px-3 py-0.5 text-sm dark:border-white/15">{tag.name}</span>
                  <Link href={`/trips?tag=${tag.slug}`} className="text-xs text-zinc-500 hover:underline dark:text-zinc-400">
                    {tag.tripCount} {tag.tripCount === 1 ? "trip" : "trips"}
                  </Link>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(tag.id)}
                    className={`${buttonClass} border border-black/15 hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10`}
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => remove(tag)}
                    className={`${buttonClass} bg-red-600 text-white hover:bg-red-700`}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
