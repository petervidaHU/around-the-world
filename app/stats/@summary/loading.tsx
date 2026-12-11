// LEARN: `loading.tsx` is shown while the sibling page.tsx of THIS slot is working
// (Next.js wraps the page in a <Suspense> boundary with this as the fallback). Because
// it belongs to the @summary slot only, the charts are not held back by it.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-lg border border-black/10 bg-zinc-100 dark:border-white/10 dark:bg-zinc-900" />
      ))}
    </div>
  );
}
