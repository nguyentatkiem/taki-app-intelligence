CREATE TABLE hunter_digests (
 id TEXT PRIMARY KEY NOT NULL,
 store TEXT NOT NULL,
 data_day TEXT NOT NULL,
 category TEXT NOT NULL,
 collection TEXT NOT NULL,
 created_at TEXT NOT NULL,
 result TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX hunter_digest_date ON hunter_digests(store,category,collection,data_day,created_at DESC);
--> statement-breakpoint
CREATE TABLE project_specs (
 id TEXT PRIMARY KEY NOT NULL,
 store TEXT NOT NULL,
 country TEXT NOT NULL,
 app_id TEXT NOT NULL,
 chart_id TEXT NOT NULL REFERENCES trending_charts(id),
 title TEXT NOT NULL,
 created_at TEXT NOT NULL,
 evidence TEXT NOT NULL,
 settings TEXT NOT NULL,
 markdown TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX project_app ON project_specs(store,country,app_id,created_at DESC);
