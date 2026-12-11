import "server-only";
import { Pool } from "pg";
import { connectionString } from "./connection-string.mjs";

// Never import this module from a Client Component: the connection string holds
// the database password.

// One shared pool per server process (survives dev hot reloads via globalThis).
const globalForDb = globalThis as unknown as { dbPool?: Pool };

export function getDb(): Pool {
  if (!globalForDb.dbPool) {
    const pool = new Pool({
      connectionString: connectionString("DATABASE_URL"), // pooled endpoint
      max: 5,
      connectionTimeoutMillis: 10_000, // leaves room for a scale-to-zero wake-up
    });
    // Neon may close idle connections; the pool replaces them on the next query.
    pool.on("error", (error) => console.error("Idle database connection closed", error.message));
    globalForDb.dbPool = pool;
  }
  return globalForDb.dbPool;
}
