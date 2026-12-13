CREATE TABLE mvp_editions (
 country TEXT NOT NULL,
 brief_day TEXT NOT NULL,
 token TEXT NOT NULL,
 frozen_at TEXT NOT NULL,
 PRIMARY KEY(country,brief_day)
);
--> statement-breakpoint
CREATE TABLE mvp_briefs (
 country TEXT NOT NULL,
 brief_day TEXT NOT NULL,
 idea_key TEXT NOT NULL,
 idea_name TEXT NOT NULL,
 market_score INTEGER NOT NULL,
 evidence_score INTEGER NOT NULL,
 brief TEXT NOT NULL,
 PRIMARY KEY(country,brief_day,idea_key),
 FOREIGN KEY(country,brief_day) REFERENCES mvp_editions(country,brief_day)
);
--> statement-breakpoint
CREATE TABLE mvp_experiments (
 id TEXT PRIMARY KEY NOT NULL,
 country TEXT NOT NULL, brief_day TEXT NOT NULL, idea_key TEXT NOT NULL,
 owner TEXT NOT NULL, start_day TEXT NOT NULL, hypothesis TEXT NOT NULL,
 created_at TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
 result_day TEXT, sample INTEGER, completed INTEGER, paid INTEGER,
 decision TEXT CHECK(decision IN ('continue','iterate','stop')), evidence TEXT, result_at TEXT,
 FOREIGN KEY(country,brief_day,idea_key) REFERENCES mvp_briefs(country,brief_day,idea_key),
 CHECK(start_day>=brief_day),
 CHECK((result_day IS NULL AND sample IS NULL AND completed IS NULL AND paid IS NULL AND decision IS NULL AND evidence IS NULL AND result_at IS NULL) OR
       (result_day IS NOT NULL AND result_day>=start_day AND sample IS NOT NULL AND sample>=0 AND completed IS NOT NULL AND completed BETWEEN 0 AND sample AND paid IS NOT NULL AND paid BETWEEN 0 AND sample AND decision IS NOT NULL AND evidence IS NOT NULL AND result_at IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX mvp_experiments_by_idea ON mvp_experiments(country,idea_key,brief_day,result_day);
--> statement-breakpoint
CREATE INDEX mvp_experiments_by_country ON mvp_experiments(country,created_at DESC,id DESC);
