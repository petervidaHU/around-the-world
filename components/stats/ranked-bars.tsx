import type { ReactNode } from "react";

// Ranked horizontal bars: the right form for "compare categories, largest first".
// Plain HTML + CSS (no SVG needed): each row is a label, a bar whose WIDTH is the
// value as a percentage of the largest, and the value printed at the tip.
//
// Spec: bars are thin (12px), rounded only at the data end, one hue, and the value at
// the tip is ONE number. Names live in the row label; details go in the tooltip.

export type RankedItem = { key: string; label: ReactNode; value: number; tooltip: string };

export function RankedBars({ items, ariaLabel }: { items: RankedItem[]; ariaLabel: string }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ol aria-label={ariaLabel} className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.key} title={item.tooltip} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 text-sm sm:grid-cols-[9rem_1fr]">
          <span className="truncate text-[var(--viz-text)]">{item.label}</span>
          <span className="flex items-center gap-2">
            <span
              className="h-3 rounded-r-[4px] bg-[var(--viz-series-1)]"
              // The only inline style: the width is computed from the data.
              style={{ width: `${Math.max(2, (item.value / max) * 85)}%` }}
            />
            <span className="tabular-nums text-[var(--viz-text-2)]">{item.value}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
