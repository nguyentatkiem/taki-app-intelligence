CREATE TABLE validation_refresh (
 country TEXT NOT NULL,
 store TEXT NOT NULL,
 app_id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('profile','reviews')),
 day TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('running','done','failed')),
 updated_at TEXT NOT NULL,
 lease TEXT NOT NULL,
 source_id TEXT,
 detail TEXT,
 PRIMARY KEY(country,store,app_id,kind,day)
);
--> statement-breakpoint
CREATE INDEX validation_refresh_day ON validation_refresh(country,day);
--> statement-breakpoint
CREATE INDEX validation_reviews_country ON review_scans(country,store,app_id,observed_at DESC);
