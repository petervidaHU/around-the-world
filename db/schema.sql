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
