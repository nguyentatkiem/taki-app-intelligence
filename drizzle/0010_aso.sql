CREATE TABLE aso_campaigns (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL, store TEXT NOT NULL, app_id TEXT NOT NULL,
 peers TEXT NOT NULL, markets TEXT NOT NULL, terms TEXT NOT NULL,
 active INTEGER NOT NULL CHECK(active IN (0,1)),
 revision INTEGER NOT NULL, updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX aso_campaign_schedule ON aso_campaigns(active,store);
--> statement-breakpoint
CREATE INDEX keyword_day_scope ON keyword_scans(store,country,observed_at,term_key);
