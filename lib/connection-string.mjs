// Shared by the app (lib/db.ts) and the setup script (scripts/db-setup.mjs).
// Neon's URLs say `sslmode=require`, which pg currently treats as `verify-full`
// but will weaken in pg 9. Ask for full verification explicitly.
/** @param {string} name */
export function connectionString(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Run \`neon env pull\` to write it to .env.local.`);
  }
  const url = new URL(value);
  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}
