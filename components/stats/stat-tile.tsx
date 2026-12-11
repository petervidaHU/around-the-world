import type { ReactNode } from "react";

// One headline number: label (sentence case) above, value large, optional note below.
// A KPI row of these is the right form for a handful of single figures (a chart of
// one number each would only add ink).
export function StatTile({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="viz flex flex-col gap-1 rounded-lg border border-black/10 p-4 dark:border-white/10">
      <span className="text-xs text-[var(--viz-text-2)]">{label}</span>
      {/* Proportional (not tabular) figures: tabular digits look loose at display sizes. */}
      <span className="text-3xl font-semibold tracking-tight text-[var(--viz-text)]">{value}</span>
      {note && <span className="text-xs text-[var(--viz-text-2)]">{note}</span>}
    </div>
  );
}
