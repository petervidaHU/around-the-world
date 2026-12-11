import type { ReactNode } from "react";

// The frame every chart sits in: a title that says WHAT is shown (not what to
// conclude), a one-line caveat that travels with the chart, the chart itself, and a
// table view of the same numbers (for screen readers, copy/paste and anyone who
// can't or won't read a graphic).
export function ChartCard({
  title,
  caveat,
  children,
  table,
}: {
  title: string;
  caveat: string;
  children: ReactNode;
  table: { headers: string[]; rows: (string | number)[][] };
}) {
  return (
    <section className="viz flex flex-col gap-3 rounded-lg border border-black/10 p-4 dark:border-white/10">
      <header>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-xs text-[var(--viz-text-2)]">{caveat}</p>
      </header>
      {children}
      <details className="text-sm">
        <summary className="cursor-pointer text-[var(--viz-text-2)]">Show data table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr>
              {table.headers.map((header) => (
                <th key={header} className="py-1 pr-4 font-medium text-[var(--viz-text-2)]">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index} className="border-t border-black/5 dark:border-white/10">
                {row.map((cell, i) => (
                  <td key={i} className="py-1 pr-4 tabular-nums">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

// Shown while a widget's data is still loading (see the Suspense boundaries).
export function ChartSkeleton({ label }: { label: string }) {
  return (
    <div
      aria-busy="true"
      aria-label={`Loading ${label}`}
      className="h-64 animate-pulse rounded-lg border border-black/10 bg-zinc-100 dark:border-white/10 dark:bg-zinc-900"
    />
  );
}
