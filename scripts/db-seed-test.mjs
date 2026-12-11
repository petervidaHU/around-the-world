// Inserts a varied set of test trips for development and statistics work.
// Safe to run repeatedly: existing slugs are skipped. Usage: npm run db:seed-test
import { Client } from "pg";
import { connectionString } from "../lib/connection-string.mjs";
import { STORIES } from "../db/trip-stories.mjs";

// [slug, name, destination, start, end, notes, subtitle, countries]
const TRIPS = [
  ["iceland-ring-road-2019", "Iceland ring road", "Iceland", "2019-06-10", "2019-06-21", "Camper van around Route 1", "Waterfalls and midnight sun", ["Iceland"]],
  ["rome-long-weekend-2019", "Rome long weekend", "Rome, Italy", "2019-09-19", "2019-09-22", "Food tour and Vatican", null, ["Italy"]],
  ["vietnam-north-to-south-2019", "Vietnam north to south", "Vietnam", "2019-11-02", "2019-11-24", "Hanoi to Ho Chi Minh City by train", "Three weeks on the Reunification Express", ["Vietnam"]],
  ["vienna-christmas-markets-2019", "Christmas markets", "Vienna, Austria", "2019-12-13", "2019-12-16", "Mulled wine everywhere", null, ["Austria"]],
  ["morocco-desert-2020", "Sahara adventure", "Morocco", "2020-02-08", "2020-02-17", "Marrakesh, Atlas, Merzouga dunes", "Camels and starry skies", ["Morocco"]],
  ["lake-balaton-2020", "Lake Balaton summer", "Balaton, Hungary", "2020-07-18", "2020-07-25", "Staycation by the lake", null, ["Hungary"]],
  ["croatia-sailing-2020", "Dalmatian sailing", "Split, Croatia", "2020-08-29", "2020-09-05", "Island hopping on a sailboat", "A week on the Adriatic", ["Croatia"]],
  ["tatra-hiking-2021", "Tatra hiking", "High Tatras", "2021-06-26", "2021-07-02", "Mountain huts and ridge walks", null, ["Slovakia", "Poland"]],
  ["greek-islands-2021", "Greek islands", "Cyclades, Greece", "2021-08-14", "2021-08-28", "Naxos, Paros, Santorini by ferry", "Two weeks of ferries and feta", ["Greece"]],
  ["paris-weekend-2021", "Paris weekend", "Paris, France", "2021-10-22", "2021-10-24", "Museums and croissants", null, ["France"]],
  ["canary-winter-sun-2022", "Winter sun", "Tenerife, Spain", "2022-01-15", "2022-01-22", "Teide volcano hike", null, ["Spain"]],
  ["scotland-highlands-2022", "Scottish Highlands", "Scotland, UK", "2022-05-07", "2022-05-16", "Isle of Skye and whisky distilleries", "Rain, lochs and single malts", ["United Kingdom"]],
  ["balkan-backpacking-2022", "Balkan backpacking", "Western Balkans", "2022-07-01", "2022-07-20", "Bus trips through six countries", "Six countries in three weeks", ["Slovenia", "Croatia", "Bosnia and Herzegovina", "Montenegro", "Albania", "North Macedonia"]],
  ["new-york-2022", "New York City", "New York, USA", "2022-09-28", "2022-10-05", "Broadway and bagels", "The city that never sleeps", ["United States"]],
  ["thailand-islands-2022", "Thai islands", "Thailand", "2022-12-10", "2023-01-02", "Bangkok, Chiang Mai, Koh Lanta over New Year", "Christmas on the beach", ["Thailand"]],
  ["berlin-work-trip-2023", "Berlin conference", "Berlin, Germany", "2023-03-14", "2023-03-17", "Tech conference plus a day off", null, ["Germany"]],
  ["japan-golden-route-2023", "Japan golden route", "Japan", "2023-04-01", "2023-04-16", "Tokyo, Hakone, Kyoto, Osaka, Hiroshima", "Two weeks of trains and temples", ["Japan"]],
  ["norway-fjords-2023", "Norwegian fjords", "Bergen, Norway", "2023-06-17", "2023-06-25", "Flåm railway and Trolltunga", null, ["Norway"]],
  ["usa-west-coast-2023", "West coast road trip", "California, USA", "2023-08-05", "2023-08-26", "San Francisco to San Diego plus national parks", "Highway 1, Yosemite and the desert", ["United States"]],
  ["prague-weekend-2023", "Prague weekend", "Prague, Czechia", "2023-11-10", "2023-11-12", "Old town and beer halls", null, ["Czechia"]],
  ["peru-bolivia-2024", "Andes expedition", "Peru and Bolivia", "2024-02-03", "2024-02-25", "Machu Picchu, Lake Titicaca, Uyuni salt flats", "Three weeks above 3000 metres", ["Peru", "Bolivia"]],
  ["amsterdam-tulips-2024", "Tulip season", "Amsterdam, Netherlands", "2024-04-19", "2024-04-22", "Keukenhof and canal cruise", null, ["Netherlands"]],
  ["alps-cycling-2024", "Alps by bike", "Alps", "2024-06-08", "2024-06-18", "Cycling over famous passes", "Climbing the Stelvio and Grossglockner", ["Austria", "Italy"]],
  ["sicily-family-2024", "Sicily with family", "Sicily, Italy", "2024-08-17", "2024-08-31", "Palermo, Etna and beaches", null, ["Italy"]],
  ["istanbul-2024", "Istanbul", "Istanbul, Türkiye", "2024-10-04", "2024-10-09", "Bazaars and Bosphorus", "Where Europe meets Asia", ["Türkiye"]],
  ["lapland-northern-lights-2025", "Northern lights", "Lapland, Finland", "2025-01-24", "2025-01-30", "Husky safari and aurora hunting", "Minus 25 degrees and green skies", ["Finland"]],
  ["south-africa-safari-2025", "Safari and Cape Town", "South Africa", "2025-03-08", "2025-03-23", "Kruger safari, Garden Route, Cape Town", "Big five and the Cape of Good Hope", ["South Africa"]],
  ["mexico-yucatan-2025", "Yucatán peninsula", "Mexico", "2025-05-10", "2025-05-24", "Cenotes, Mayan ruins, Tulum", null, ["Mexico"]],
  ["baltic-road-trip-2025", "Baltic road trip", "Baltic states", "2025-07-12", "2025-07-22", "Vilnius, Riga, Tallinn", "Three capitals in ten days", ["Lithuania", "Latvia", "Estonia"]],
  ["london-weekend-2025", "London weekend", "London, UK", "2025-09-26", "2025-09-28", "West End show", null, ["United Kingdom"]],
  ["australia-nz-2025", "Australia and New Zealand", "Oceania", "2025-11-01", "2025-12-05", "Sydney, Great Barrier Reef, both NZ islands", "Five weeks down under", ["Australia", "New Zealand"]],
  ["madeira-hiking-2026", "Madeira hiking", "Madeira, Portugal", "2026-03-14", "2026-03-21", "Levada walks", null, ["Portugal"]],
  ["georgia-caucasus-2026", "Caucasus mountains", "Georgia", "2026-06-06", "2026-06-17", "Tbilisi, Kazbegi, wine country", "Supra feasts and mountain villages", ["Georgia"]],
  // Upcoming and incomplete trips, to exercise edge cases in statistics.
  ["copenhagen-2027", "Copenhagen", "Copenhagen, Denmark", "2027-02-12", "2027-02-15", "Planned: design museums", null, ["Denmark"]],
  ["patagonia-someday", "Patagonia someday", "Patagonia", null, null, "Dream trip, no dates yet", null, ["Argentina", "Chile"]],
];

// slug -> tag names. Applied (idempotently) to whichever of these trips exist.
const TAGS = {
  "summer-road-trip-portugal": ["road trip", "beach", "food"],
  "city-break-kyoto": ["city break", "culture"],
  "iceland-ring-road-2019": ["road trip", "nature", "adventure"],
  "rome-long-weekend-2019": ["city break", "food", "culture"],
  "vietnam-north-to-south-2019": ["backpacking", "food", "adventure"],
  "vienna-christmas-markets-2019": ["city break", "winter"],
  "morocco-desert-2020": ["adventure", "culture"],
  "lake-balaton-2020": ["family", "beach"],
  "croatia-sailing-2020": ["beach", "sailing"],
  "tatra-hiking-2021": ["hiking", "nature"],
  "greek-islands-2021": ["beach", "food"],
  "paris-weekend-2021": ["city break", "culture", "food"],
  "canary-winter-sun-2022": ["beach", "hiking", "winter"],
  "scotland-highlands-2022": ["road trip", "hiking", "nature"],
  "balkan-backpacking-2022": ["backpacking", "adventure"],
  "new-york-2022": ["city break", "culture"],
  "thailand-islands-2022": ["beach", "backpacking", "winter"],
  "berlin-work-trip-2023": ["work", "city break"],
  "japan-golden-route-2023": ["culture", "food", "city break"],
  "norway-fjords-2023": ["hiking", "nature"],
  "usa-west-coast-2023": ["road trip", "nature", "adventure"],
  "prague-weekend-2023": ["city break", "food"],
  "peru-bolivia-2024": ["adventure", "hiking", "culture"],
  "amsterdam-tulips-2024": ["city break", "nature"],
  "alps-cycling-2024": ["cycling", "adventure", "nature"],
  "sicily-family-2024": ["family", "beach", "food"],
  "istanbul-2024": ["city break", "culture", "food"],
  "lapland-northern-lights-2025": ["winter", "nature", "adventure"],
  "south-africa-safari-2025": ["adventure", "nature", "road trip"],
  "mexico-yucatan-2025": ["beach", "culture"],
  "baltic-road-trip-2025": ["road trip", "city break"],
  "london-weekend-2025": ["city break", "culture"],
  "australia-nz-2025": ["adventure", "nature", "road trip"],
  "madeira-hiking-2026": ["hiking", "nature"],
  "georgia-caucasus-2026": ["hiking", "food", "culture"],
  "copenhagen-2027": ["city break"],
};
const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const db = new Client({ connectionString: connectionString("DATABASE_URL_UNPOOLED") });
await db.connect();
let inserted = 0;
try {
  for (const [slug, name, destination, start, end, notes, subtitle, countries] of TRIPS) {
    const story = STORIES[slug];
    const mainText = story?.text ?? null;
    const { rowCount } = await db.query(
      `INSERT INTO trips (slug, name, destination, start_date, end_date, notes, subtitle, main_text, countries)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (slug) DO NOTHING`,
      [slug, name, destination, start, end, notes, subtitle ?? story?.subtitle ?? null, mainText, countries],
    );
    inserted += rowCount;
  }
  let tagged = 0;
  for (const [tripSlug, names] of Object.entries(TAGS)) {
    const trip = (await db.query("SELECT id FROM trips WHERE slug = $1", [tripSlug])).rows[0];
    if (!trip) continue;
    const { rows } = await db.query(
      `INSERT INTO tags (slug, name) SELECT s, n FROM unnest($1::text[], $2::text[]) AS t(s, n)
       ON CONFLICT (slug) DO UPDATE SET slug = tags.slug RETURNING id`,
      [names.map(slugOf), names],
    );
    const link = await db.query(
      "INSERT INTO trip_tags (trip_id, tag_id) SELECT $1, unnest($2::uuid[]) ON CONFLICT DO NOTHING",
      [trip.id, rows.map((r) => r.id)],
    );
    tagged += link.rowCount;
  }
  await db.query("REFRESH MATERIALIZED VIEW stats_yearly"); // rows were inserted with plain SQL
  const { total } = (await db.query("SELECT count(*)::int AS total FROM trips")).rows[0];
  console.log(`Inserted ${inserted} test trips (${total} trips in total), added ${tagged} trip tags.`);
} finally {
  await db.end();
}
