CREATE TABLE builder_packs (
 id TEXT PRIMARY KEY NOT NULL,
 country TEXT NOT NULL,
 niche TEXT NOT NULL,
 data_day TEXT NOT NULL,
 created_at TEXT NOT NULL,
 name TEXT NOT NULL,
 config TEXT NOT NULL,
 contents TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX builder_country_recent ON builder_packs(country,created_at DESC);

