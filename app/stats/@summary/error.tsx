"use client";

// LEARN: `error.tsx` must be a Client Component. It catches errors thrown while the
// sibling page renders and shows this instead; `reset` re-renders the segment. Since
// it lives inside the @summary slot, a failure here leaves the OTHER slot untouched.
export default function SlotError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-red-300 p-4 text-sm dark:border-red-900">
      <p className="text-red-700 dark:text-red-400">The summary could not be loaded.</p>
      <button type="button" onClick={reset} className="mt-2 rounded-md border border-black/15 px-3 py-1 dark:border-white/15">
        Try again
      </button>
    </div>
  );
}
