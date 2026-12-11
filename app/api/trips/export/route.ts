// GET /api/trips/export?tag=hiking&year=2024  ->  trips.csv, streamed.
//
// WHO USES THIS? A person (via a plain link or button: <a href="/api/trips/export">,
// the browser just downloads the file) or a tool such as Excel, a backup script or
// a spreadsheet import. A Server Action cannot do this: an action returns data to
// React code, it cannot send a file download. THIS is the right use of a Route
// Handler, so it is a good one to keep even after Nest.js arrives.
//
// HOW IT WORKS: validate the same filters as the list, then stream the result in
// batches so a huge export never sits in memory (see the ReadableStream below).
// LEARN: static segments win over dynamic ones, so /api/trips/export is this file
// and not `[slug]` with slug="export". (A trip whose slug is literally "export"
// would be unreachable through the API; slugs get a random suffix when created in
// the app, so this is only a theoretical clash.)
import type { NextRequest } from "next/server";
import { guard, validationError } from "@/lib/api";
import { parseTripQuery } from "@/lib/trip-query";
import { queryTrips } from "@/lib/trips-repo";

const COLUMNS = ["slug", "name", "destination", "start_date", "end_date", "countries", "tags", "notes", "subtitle"];
const BATCH_SIZE = 100;

// CSV quoting (RFC 4180): wrap in quotes when the cell has a comma, quote or
// newline, and double any quote inside.
// SECURITY: spreadsheet apps execute cells that START with = + - or @ as formulas
// ("CSV injection"). Prefixing a single quote makes them plain text.
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export const GET = guard(async (request: NextRequest) => {
  const parsed = parseTripQuery(request.nextUrl.searchParams);
  if (!parsed.success) return validationError(parsed.error, "Invalid query parameters.");
  // `page` and `pageSize` are ignored: an export returns everything that matches.
  const query = { ...parsed.data, page: 1, pageSize: BATCH_SIZE };

  const encoder = new TextEncoder();
  let page = 1;
  let finished = false;

  // LEARN: instead of loading every row and building one giant string, stream the
  // file. A ReadableStream calls `pull` whenever the consumer is ready for more;
  // each call fetches ONE batch from the database and enqueues it. Memory stays
  // flat whether the export has 40 rows or 4 million, and the browser starts
  // downloading immediately.
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (finished) return;
      try {
        if (page === 1) controller.enqueue(encoder.encode("﻿" + COLUMNS.join(",") + "\r\n")); // BOM: Excel reads UTF-8
        const { items } = await queryTrips({ ...query, page });
        const lines = items.map((trip) =>
          [
            trip.slug,
            trip.name,
            trip.destination,
            trip.startDate,
            trip.endDate,
            trip.countries.join("; "),
            trip.tags.map((tag) => tag.name).join("; "),
            trip.notes,
            trip.subtitle,
          ]
            .map(cell)
            .join(","),
        );
        if (lines.length > 0) controller.enqueue(encoder.encode(lines.join("\r\n") + "\r\n"));
        if (items.length < BATCH_SIZE) {
          finished = true;
          controller.close();
        }
        page += 1;
      } catch (error) {
        // Headers were already sent, so we can't switch to a 500: abort the stream.
        // The client sees a failed/truncated download instead of a "complete" bad file.
        console.error("CSV export failed", error);
        controller.error(error);
      }
    },
    cancel() {
      finished = true; // the client went away: stop querying
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      // `attachment` makes browsers download the file instead of displaying it.
      "Content-Disposition": 'attachment; filename="trips.csv"',
      "Cache-Control": "no-store",
    },
  });
});
