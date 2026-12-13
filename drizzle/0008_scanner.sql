CREATE TABLE scanner_editions (
 id TEXT PRIMARY KEY NOT NULL,
 data_day TEXT NOT NULL,
 created_at TEXT NOT NULL,
 n_top INTEGER NOT NULL CHECK(n_top BETWEEN 0 AND 100),
 coverage INTEGER NOT NULL CHECK(coverage BETWEEN 0 AND 32),
 snapshot TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX scanner_archive ON scanner_editions(data_day DESC,created_at DESC);
