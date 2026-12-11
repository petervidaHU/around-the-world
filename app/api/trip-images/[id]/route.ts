import { getImageFile } from "@/lib/trips-repo";

// WHO USES THIS? Every page that shows an uploaded trip photo. The HTML contains
// <img src="/api/trip-images/<id>"> and the BROWSER fetches it. Images are stored
// as bytes in Postgres, and an <img> tag can only load a URL, so a Route Handler
// has to turn the database row back into an image response. Keep it.

// LEARN: a Route Handler is a `route.ts` file exporting functions named after
// HTTP methods. It returns a standard Web `Response` (no React involved), which
// is what you want for binary data. `RouteContext<'/path/[param]'>` is a global
// type helper that gives `params` its exact shape; `params` is a Promise.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, ctx: RouteContext<"/api/trip-images/[id]">) {
  const { id } = await ctx.params;
  // Validate before touching the database: a malformed id would make Postgres throw.
  if (!UUID.test(id)) return new Response("Not found", { status: 404 });

  const file = await getImageFile(id);
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType,
      // The id is unique per upload, so the bytes at this URL never change:
      // browsers and CDNs may keep them for a year without asking again.
      "Cache-Control": "public, max-age=31536000, immutable",
      // Never let a browser guess a different type (e.g. run an upload as HTML).
      "X-Content-Type-Options": "nosniff",
    },
  });
}
