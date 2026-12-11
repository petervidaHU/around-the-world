import "server-only";
import { getDb } from "./db";

// Kept in its own module on purpose: trips-repo.ts calls it after every write,
// and stats-repo.ts imports from trips-repo.ts. Putting it in stats-repo.ts would
// create an import cycle (A imports B imports A), which breaks in confusing ways.

// Rebuilds the `stats_yearly` materialized view. LEARN: CONCURRENTLY lets readers
// keep using the old contents while the new ones are built (it needs the UNIQUE
// index from db/schema.sql), and it cannot run inside a transaction block, which
// is why this is a plain pool query and not part of the write transaction.
export async function refreshStatsView(): Promise<void> {
  await getDb().query("REFRESH MATERIALIZED VIEW CONCURRENTLY stats_yearly");
}

// For callers that just wrote a trip: the write already succeeded, so a failing
// refresh must not turn it into an error. Log it and move on; the view is
// rebuilt by the next write or by the scheduled refresh endpoint.
export async function refreshStatsViewQuietly(): Promise<void> {
  try {
    await refreshStatsView();
  } catch (error) {
    console.error("Could not refresh stats_yearly", error);
  }
}
