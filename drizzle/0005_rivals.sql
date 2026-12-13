CREATE TABLE rival_snapshots (
 id TEXT PRIMARY KEY NOT NULL,
 store TEXT NOT NULL,
 country TEXT NOT NULL,
 app_id TEXT NOT NULL,
 data_day TEXT NOT NULL,
 observed_at TEXT NOT NULL,
 origin TEXT NOT NULL,
 profile TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX rival_history ON rival_snapshots(store,country,app_id,data_day DESC,observed_at DESC);
--> statement-breakpoint
CREATE TABLE rival_monitors (
 store TEXT NOT NULL,
 country TEXT NOT NULL,
 app_id TEXT NOT NULL,
 title TEXT NOT NULL,
 enabled INTEGER NOT NULL,
 changed_at TEXT NOT NULL,
 PRIMARY KEY(store,country,app_id)
);
