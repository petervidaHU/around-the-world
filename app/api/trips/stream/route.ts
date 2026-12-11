// GET /api/trips/stream  ->  Server-Sent Events (SSE): a one-way, long-lived
// HTTP response. The server pushes a message whenever the trips table changes.
//
// WHO USES THIS? Currently no page does: it is a demo. The intended consumer is
// browser code (a Client Component) that wants LIVE updates without polling:
//
//   const source = new EventSource("/api/trips/stream");
//   source.addEventListener("trips", () => router.refresh()); // re-render the page
//
// Server Components and Server Actions are request/response only: they cannot keep
// a connection open and push, so live updates are a real reason for a Route Handler.
// Anyone else (a dashboard, a CLI) can read the same stream with `curl -N`.
//
// HOW IT WORKS: each `pull` waits 2 s, fingerprints the table, and sends either a
// `trips` event (changed) or a keep-alive comment. It ends after 60 s or when the
// client disconnects; EventSource then reconnects by itself.
//
// Try it:  curl -N localhost:3000/api/trips/stream
//
// LEARN: SSE vs WebSockets. SSE is plain HTTP (works through proxies, the browser's
// `EventSource` reconnects by itself) but only flows server -> client. Perfect for
// "something changed" notifications; use WebSockets only when the client must also
// push a stream of messages.
import type { NextRequest } from "next/server";
import { guard } from "@/lib/api";
import { getTripsVersion } from "@/lib/trips-repo";

const POLL_MS = 2_000;
const MAX_LIFETIME_MS = 60_000; // end the stream politely; EventSource reconnects

// Resolves after `ms`, or immediately when `signal` aborts (client disconnected).
const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true });
  });

export const GET = guard(async (request: NextRequest) => {
  const encoder = new TextEncoder();
  const startedAt = Date.now();
  let lastVersion: string | undefined;
  let first = true;

  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      // `request.signal` aborts when the client closes the connection. Always
      // honour it, or the loop keeps querying the database for nobody.
      if (request.signal.aborted || Date.now() - startedAt > MAX_LIFETIME_MS) {
        controller.close();
        return;
      }
      if (!first) await sleep(POLL_MS, request.signal);
      first = false;

      const snapshot = await getTripsVersion();
      if (snapshot.version !== lastVersion) {
        lastVersion = snapshot.version;
        // SSE wire format: "field: value" lines, a blank line ends the message.
        controller.enqueue(encoder.encode(`event: trips\ndata: ${JSON.stringify(snapshot)}\n\n`));
      } else {
        // A line starting with ":" is a comment: invisible to the client's code but
        // it keeps proxies from closing a connection that looks idle.
        controller.enqueue(encoder.encode(`: keep-alive\n\n`));
      }
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform", // never cache or compress/transform an event stream
      "X-Accel-Buffering": "no", // tells nginx-style proxies not to buffer the stream
    },
  });
});
