// POST /api/stats/refresh  ->  rebuilds the stats_yearly materialized view and expires
// the cached statistics. This is the "refresh job" endpoint.
//
// WHO USES THIS? A scheduler (cron, GitHub Actions, a hosting provider's cron), after
// the database was changed outside the app (a SQL import, a seed script) or just to be
// safe once a day, because "completed trip" depends on today's date. Trip writes made
// through the app refresh the view themselves (see lib/trips-repo.ts), so people never
// need to call this. Not for browsers: it needs a secret.
//
//   curl -X POST -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/stats/refresh
//
// NOTE: some schedulers can only send GET. A GET with side effects is bad practice
// (prefetchers and crawlers may trigger it), so decide knowingly before adding one.
import { revalidateTag } from "next/cache";
import { apiError, guard, hasBearerToken } from "@/lib/api";
import { refreshStatsView } from "@/lib/stats-refresh";
import { STATS_TAG } from "@/lib/stats-repo";

export const POST = guard(async (request: Request) => {
  const secret = process.env.CRON_SECRET;
  // Fail closed: no (or a weak) secret configured means nobody may call this.
  if (!secret || secret.length < 16) {
    return apiError(503, "refresh_not_configured", "The refresh job is not configured on this server.");
  }
  // 401 = "who are you?" (missing/wrong credentials). Compare with `hasBearerToken`,
  // never `===`, so response timing can't reveal the secret.
  if (!hasBearerToken(request, secret)) {
    return apiError(401, "unauthorized", "A valid bearer token is required.", undefined, { "WWW-Authenticate": "Bearer" });
  }

  await refreshStatsView();
  // Expire the cached results so the next page view reads the fresh view.
  revalidateTag(STATS_TAG, { expire: 0 });

  return Response.json({ refreshed: true, at: new Date().toISOString() });
});
