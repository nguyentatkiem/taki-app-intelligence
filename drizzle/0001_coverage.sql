ALTER TABLE trending_charts ADD COLUMN verified_depth INTEGER;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS exact_market ON trending_charts(store,country,collection,category,data_day DESC,observed_at DESC);
--> statement-breakpoint
CREATE TABLE scan_settings (
 scope TEXT PRIMARY KEY,store TEXT NOT NULL,country TEXT NOT NULL,category TEXT NOT NULL,
 collection TEXT NOT NULL,enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),changed_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE found_apps (
 store TEXT NOT NULL,country TEXT NOT NULL,app_id TEXT NOT NULL,title TEXT NOT NULL,info TEXT NOT NULL,
 captured TEXT NOT NULL,PRIMARY KEY(store,country,app_id)
);
--> statement-breakpoint
CREATE INDEX source_run_state ON source_runs(scope,status,started_at DESC);
