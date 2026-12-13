CREATE TABLE IF NOT EXISTS visibility_monitors (
 id TEXT PRIMARY KEY, country TEXT NOT NULL, language TEXT NOT NULL, query_text TEXT NOT NULL,
 brand TEXT NOT NULL, aliases TEXT NOT NULL, paid_enabled INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS visibility_by_market ON visibility_monitors(country,created_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS visibility_observations (
 monitor_id TEXT NOT NULL REFERENCES visibility_monitors(id), source_id TEXT NOT NULL,
 observed_at TEXT NOT NULL, observed_day TEXT NOT NULL, origin TEXT NOT NULL,
 status TEXT NOT NULL, mentions INTEGER, excerpt TEXT NOT NULL, citations TEXT NOT NULL,
 PRIMARY KEY(monitor_id,source_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS visibility_history ON visibility_observations(monitor_id,observed_day);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS visibility_attempts (
 monitor_id TEXT NOT NULL REFERENCES visibility_monitors(id), budget_day TEXT NOT NULL,
 status TEXT NOT NULL, started_at TEXT NOT NULL, source_id TEXT, detail TEXT,
 PRIMARY KEY(budget_day,monitor_id)
);
