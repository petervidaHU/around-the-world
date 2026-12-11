// GET /api/trips/:slug/og  ->  a 1200x630 PNG "social card" for the trip.
// Link previews (Slack, X, WhatsApp...) show it when the trip page is shared.
//
// WHO USES THIS? Crawlers and chat apps, indirectly. The trip page's metadata
// (app/trip/[...slug]/page.tsx -> generateMetadata) puts this URL in an
// <meta property="og:image"> tag; when someone pastes a trip link into Slack, the
// app fetches this URL to draw the preview. Browsers and crawlers can only load
// a URL, which is why it has to be a Route Handler. Keep it.
import { ImageResponse } from "next/og";
import { findTripBySlug } from "@/lib/trips-repo";

// LEARN: `ImageResponse` turns JSX into a PNG (using Satori). It is NOT React DOM:
// only a subset of CSS works, layouts must use flexbox, and every element with
// more than one child needs `display: "flex"`. Styles are inline objects.
export async function GET(_request: Request, ctx: RouteContext<"/api/trips/[slug]/og">) {
  const { slug } = await ctx.params;
  const trip = await findTripBySlug(slug); // cached, so repeated card renders are cheap
  if (!trip) return new Response("Not found", { status: 404 });

  const dates = [trip.startDate, trip.endDate].filter(Boolean).join("  →  ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
          color: "white",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, opacity: 0.7 }}>Around the World</div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>{trip.name}</div>
          {trip.subtitle && <div style={{ display: "flex", fontSize: 38, marginTop: 20, opacity: 0.85 }}>{trip.subtitle}</div>}
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 32 }}>
            {[trip.destination, dates].filter(Boolean).join("  ·  ")}
          </div>
          <div style={{ display: "flex", marginTop: 20 }}>
            {trip.tags.slice(0, 5).map((tag) => (
              <div
                key={tag.id}
                style={{
                  display: "flex",
                  marginRight: 12,
                  padding: "6px 18px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.18)",
                  fontSize: 26,
                }}
              >
                {tag.name}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      // Browsers/CDNs may reuse the card for an hour; edits show up after that.
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    },
  );
}
