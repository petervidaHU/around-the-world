"use client";

// LEARN: the filters live in the URL (?year=2024&country=Italy), not in React state.
// That makes every filtered view bookmarkable and shareable, works with the back
// button, and lets the SERVER components read the same values from `searchParams`.
// This component only has to WRITE the URL; the server does the rest.
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import type { FilterOptions } from "@/lib/stats";

const selectClass =
  "rounded-md border border-black/15 bg-white px-2 py-1 text-sm dark:border-white/15 dark:bg-zinc-900";

export function StatsFilters({ options }: { options: FilterOptions }) {
  // `useSearchParams` reads the current query string in a Client Component. During
  // prerendering the query is unknown, so a component that uses it must sit inside
  // a <Suspense> boundary (the layout provides one).
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function setFilter(key: "year" | "country", value: string) {
    // Copy the current query so other params survive, then set or remove one key.
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const query = next.toString();
    // `replace` (not `push`) so flipping filters doesn't fill the back-button history.
    // The transition keeps the old UI on screen (and gives us `pending`) while the
    // server components for the new filters stream in.
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  const year = searchParams.get("year") ?? "";
  const country = searchParams.get("country") ?? "";

  return (
    <div className="flex flex-wrap items-end gap-4" aria-busy={pending}>
      <label className="flex flex-col gap-1 text-xs text-zinc-500 dark:text-zinc-400">
        Year
        <select value={year} onChange={(e) => setFilter("year", e.target.value)} className={selectClass}>
          <option value="">All years</option>
          {options.years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs text-zinc-500 dark:text-zinc-400">
        Country
        <select value={country} onChange={(e) => setFilter("country", e.target.value)} className={selectClass}>
          <option value="">All countries</option>
          {options.countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      {(year || country) && (
        <button
          type="button"
          onClick={() => startTransition(() => router.replace(pathname, { scroll: false }))}
          className="pb-1 text-sm text-zinc-500 hover:underline dark:text-zinc-400"
        >
          Reset
        </button>
      )}
      {pending && <span className="pb-1 text-xs text-zinc-500">Updating…</span>}
    </div>
  );
}
