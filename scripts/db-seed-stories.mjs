// Writes the sample stories (db/trip-stories.mjs) into trips that still have no
// story or only a placeholder one. Trips you edited yourself are left alone.
// Safe to run repeatedly. Usage: npm run db:seed-stories
import { Client } from "pg";
import { connectionString } from "../lib/connection-string.mjs";
import { STORIES } from "../db/trip-stories.mjs";

const db = new Client({ connectionString: connectionString("DATABASE_URL_UNPOOLED") });
await db.connect();
let updated = 0;
try {
  await db.query("BEGIN");
  for (const [slug, { subtitle, text }] of Object.entries(STORIES)) {
    const { rowCount } = await db.query(
      `UPDATE trips SET main_text = $2, subtitle = COALESCE(subtitle, $3)
        WHERE slug = $1
          AND (main_text IS NULL OR main_text LIKE '%test trip text%' OR char_length(main_text) < 100)`,
      [slug, text, subtitle],
    );
    updated += rowCount;
  }
  await db.query("COMMIT");
  console.log(`Updated stories for ${updated} of ${Object.keys(STORIES).length} trips.`);
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}
