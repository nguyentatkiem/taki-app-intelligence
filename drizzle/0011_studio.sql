CREATE TABLE studio_follows (
 id TEXT PRIMARY KEY, store TEXT NOT NULL, country TEXT NOT NULL, publisher_id TEXT NOT NULL,
 publisher_name TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1, channels TEXT NOT NULL DEFAULT '[]',
 baseline_at TEXT, last_seen TEXT, last_attempt TEXT, failure TEXT, lease TEXT, lease_until TEXT,
 coverage TEXT, source_url TEXT, UNIQUE(store,country,publisher_id)
);
--> statement-breakpoint
CREATE TABLE studio_apps (
 follow_id TEXT NOT NULL REFERENCES studio_follows(id), app_id TEXT NOT NULL, title TEXT NOT NULL,
 released TEXT, first_seen TEXT NOT NULL, last_seen TEXT NOT NULL, PRIMARY KEY(follow_id,app_id)
);
--> statement-breakpoint
CREATE TABLE studio_events (
 follow_id TEXT NOT NULL REFERENCES studio_follows(id), app_id TEXT NOT NULL, detected_at TEXT NOT NULL,
 kind TEXT NOT NULL, PRIMARY KEY(follow_id,app_id)
);
--> statement-breakpoint
CREATE TABLE studio_deliveries (
 follow_id TEXT NOT NULL, app_id TEXT NOT NULL, channel TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
 attempt TEXT, updated TEXT, detail TEXT, PRIMARY KEY(follow_id,app_id,channel),
 FOREIGN KEY(follow_id,app_id) REFERENCES studio_events(follow_id,app_id)
);
--> statement-breakpoint
CREATE INDEX studio_delivery_queue ON studio_deliveries(status,updated);
