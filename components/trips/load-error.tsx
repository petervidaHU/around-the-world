"use client";

export function LoadError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p>Could not load trips from the database.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-md border border-black/15 px-3 py-1 text-sm font-medium dark:border-white/15"
      >
        Try again
      </button>
    </div>
  );
}
