// Rebuilds the stats_yearly materialized view by hand. Usage: npm run db:refresh-stats
// Run it after changing trips directly in SQL (the app itself refreshes after its own
// writes). The running app may keep showing cached numbers for up to an hour; call
// POST /api/stats/refresh instead to expire that cache too.
import { Client } from "pg";
import { connectionString } from "../lib/connection-string.mjs";

const db = new Client({ connectionString: connectionString("DATABASE_URL_UNPOOLED") });
await db.connect();
try {
  await db.query("REFRESH MATERIALIZED VIEW stats_yearly");
  const { rows } = await db.query("SELECT count(*)::int AS years, COALESCE(sum(trips), 0)::int AS trips FROM stats_yearly");
  console.log(`stats_yearly refreshed: ${rows[0].trips} trips across ${rows[0].years} years.`);
} finally {
  await db.end();
}
