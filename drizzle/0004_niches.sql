CREATE TABLE niche_briefs (
 id TEXT PRIMARY KEY NOT NULL,
 country TEXT NOT NULL,
 data_day TEXT NOT NULL,
 created_at TEXT NOT NULL,
 body TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX brief_country_day ON niche_briefs(country,data_day DESC,created_at DESC);
--> statement-breakpoint
CREATE TABLE niche_volume (
 id TEXT PRIMARY KEY NOT NULL,
 country TEXT NOT NULL,
 store TEXT NOT NULL,
 topic TEXT NOT NULL,
 data_day TEXT NOT NULL,
 created_at TEXT NOT NULL,
 observed INTEGER NOT NULL,
 share_low REAL NOT NULL,
 share_high REAL NOT NULL,
 sample_source TEXT NOT NULL,
 share_source TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX volume_lookup ON niche_volume(country,data_day,topic,store,created_at DESC);

