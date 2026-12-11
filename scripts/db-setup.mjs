// Creates the tables and seeds sample trips into an empty table.
// Safe to run repeatedly. Usage: npm run db:setup
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { connectionString } from "../lib/connection-string.mjs";

const readSql = (name) => readFile(new URL(`../db/${name}`, import.meta.url), "utf8");

// Schema changes use the direct (unpooled) connection.
const db = new Client({ connectionString: connectionString("DATABASE_URL_UNPOOLED") });
await db.connect();

try {
  await db.query("BEGIN");
  await db.query(await readSql("schema.sql"));
  const total = Number((await db.query("SELECT count(*) AS total FROM trips")).rows[0].total);
  if (total === 0) await db.query(await readSql("seed.sql"));
  await db.query("COMMIT");
  console.log(`Database is ready (${total === 0 ? "seeded sample trips" : `${total} trips already there`}).`);
} finally {
  await db.end();
}
