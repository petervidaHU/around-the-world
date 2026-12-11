// LEARN: this is the `children` slot of the stats layout (the "implicit" slot). It holds
// no data, so it is part of the static shell and is prerendered at build time.
export default function StatsNotes() {
  return (
    <aside className="max-w-3xl text-xs leading-5 text-zinc-500 dark:text-zinc-400">
      <h2 className="mb-1 font-medium text-zinc-700 dark:text-zinc-300">How these numbers are calculated</h2>
      <ul className="list-disc pl-4">
        <li>Only completed trips count: they have a start date and their last day is today or earlier.</li>
        <li>A trip lasts from its start to its end date, both days included. A trip with no end date counts as one day.</li>
        <li>A trip belongs to the year and month it started in, even if it ends later.</li>
        <li>Countries are counted once, however many trips visit them. Planned and undated trips are listed separately.</li>
      </ul>
    </aside>
  );
}
