CREATE TABLE IF NOT EXISTS trips (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text        NOT NULL UNIQUE,
  name        text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  destination text        NOT NULL DEFAULT '' CHECK (char_length(destination) <= 200),
  start_date  date,
  end_date    date,
  notes       text        NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  subtitle    text,
  main_text   text,
  countries   text[],
  images      jsonb,
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp()
);

-- Uploaded trip images. The bytes live in Postgres so uploads survive deploys
-- and need no extra storage service; /api/trip-images/[id] serves them.
CREATE TABLE IF NOT EXISTS trip_images (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id      uuid        NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
  content_type text        NOT NULL,
  data         bytea       NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS trip_images_trip_id_idx ON trip_images (trip_id);

-- User-facing labels ("hiking", "family"...) many-to-many with trips.
CREATE TABLE IF NOT EXISTS tags (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  slug       text        NOT NULL UNIQUE,  -- slugified name; also what ?tag= uses
  name       text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS trip_tags (
  trip_id uuid NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
  tag_id  uuid NOT NULL REFERENCES tags (id)  ON DELETE CASCADE,
  PRIMARY KEY (trip_id, tag_id)
);
CREATE INDEX IF NOT EXISTS trip_tags_tag_id_idx ON trip_tags (tag_id);
