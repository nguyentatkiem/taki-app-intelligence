CREATE TABLE business_cases (
 id TEXT PRIMARY KEY NOT NULL,
 country TEXT NOT NULL,
 store TEXT NOT NULL,
 topic TEXT NOT NULL,
 data_day TEXT NOT NULL,
 created_at TEXT NOT NULL,
 title TEXT NOT NULL,
 payload TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX business_case_history ON business_cases(country,created_at DESC);
