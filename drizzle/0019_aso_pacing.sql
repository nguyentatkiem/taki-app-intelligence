CREATE TABLE aso_source_limits (
 store TEXT PRIMARY KEY,
 retry_at TEXT NOT NULL DEFAULT '',
 reason TEXT NOT NULL DEFAULT '',
 lease_id TEXT NOT NULL DEFAULT '',
 lease_until TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE TABLE aso_source_failures (
 day TEXT NOT NULL, store TEXT NOT NULL, country TEXT NOT NULL, kind TEXT NOT NULL,
 item TEXT NOT NULL, reason TEXT NOT NULL, attempted_at TEXT NOT NULL,
 PRIMARY KEY(day,store,country,kind,item)
);
