// A column chart drawn as plain SVG on the server. No chart library, no client
// JavaScript: it is a Server Component that turns numbers into SVG paths.
//
// LEARN: a Server Component can return ANY JSX, including SVG. Because this runs on
// the server, the browser receives finished markup and the chart costs no bundle size.
// Hover tooltips are native: the browser shows the text of an SVG <title> child.

export type Column = {
  label: string; // x-axis label
  value: number;
  tooltip: string; // shown on hover and read by screen readers
  muted?: boolean; // de-emphasised (gray) when another column is highlighted
};

const WIDTH = 640;
const HEIGHT = 220;
const MARGIN = { top: 14, right: 8, bottom: 26, left: 32 };
const MAX_BAR = 24; // bars are thin: never fill the whole slot
const RADIUS = 4; // rounded data end, square at the baseline

// Picks a "round" axis maximum (4, 6, 8, 10, 20, 50...) so ticks land on clean numbers.
function niceMax(max: number): { top: number; step: number } {
  if (max <= 4) return { top: 4, step: 1 };
  const rough = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((candidate) => candidate >= rough) ?? 10 * magnitude;
  return { top: Math.ceil(max / step) * step, step };
}

export function ColumnChart({ data, ariaLabel }: { data: Column[]; ariaLabel: string }) {
  const max = Math.max(0, ...data.map((d) => d.value));
  const { top, step } = niceMax(max);
  const plotWidth = WIDTH - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const band = plotWidth / Math.max(1, data.length);
  const barWidth = Math.min(MAX_BAR, band * 0.6);
  const baseline = MARGIN.top + plotHeight;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const y = (value: number) => baseline - (value / top) * plotHeight;

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={ariaLabel} className="h-auto w-full">
      {/* Recessive hairline grid; the tick labels carry the values we don't label directly. */}
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(tick)} y2={y(tick)} stroke="var(--viz-grid)" strokeWidth={1} />
          <text x={MARGIN.left - 6} y={y(tick)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="var(--viz-text-2)">
            {tick}
          </text>
        </g>
      ))}

      {data.map((column, index) => {
        const x = MARGIN.left + band * index + (band - barWidth) / 2;
        const height = (column.value / top) * plotHeight;
        const r = Math.min(RADIUS, height);
        const isMax = column.value === max && max > 0;
        return (
          <g key={column.label}>
            <title>{column.tooltip}</title>
            {/* Invisible full-height hit area: hovering the empty space above a short bar still works. */}
            <rect x={MARGIN.left + band * index} y={MARGIN.top} width={band} height={plotHeight} fill="transparent" />
            {height > 0 && (
              <path
                d={`M${x},${baseline} V${baseline - height + r} a${r},${r} 0 0 1 ${r},${-r} H${x + barWidth - r} a${r},${r} 0 0 1 ${r},${r} V${baseline} Z`}
                fill={column.muted ? "var(--viz-muted)" : "var(--viz-series-1)"}
              />
            )}
            {/* Label sparingly: only the tallest column gets a number on its cap. */}
            {isMax && (
              <text x={x + barWidth / 2} y={baseline - height - 5} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--viz-text)">
                {column.value}
              </text>
            )}
            <text x={x + barWidth / 2} y={baseline + 16} textAnchor="middle" fontSize={11} fill="var(--viz-text-2)">
              {column.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
