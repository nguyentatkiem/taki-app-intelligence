CREATE TABLE trending_charts (
  id TEXT PRIMARY KEY NOT NULL,
  store TEXT NOT NULL,
  country TEXT NOT NULL,
  collection TEXT NOT NULL DEFAULT 'top_free',
  category TEXT NOT NULL DEFAULT 'all',
  data_day TEXT NOT NULL,
  observed_at TEXT NOT NULL,
  source_updated TEXT,
  source TEXT NOT NULL,
  depth INTEGER NOT NULL CHECK(depth BETWEEN 1 AND 100),
  digest TEXT NOT NULL,
  UNIQUE (store, country, collection, category, data_day, digest)
);
--> statement-breakpoint
CREATE INDEX chart_lookup ON trending_charts(store,country,data_day DESC,observed_at DESC);
--> statement-breakpoint
CREATE TABLE trending_chart_entries (
  chart_id TEXT NOT NULL REFERENCES trending_charts(id),
  rank INTEGER NOT NULL CHECK(rank>=1),
  app_id TEXT NOT NULL,
  title TEXT NOT NULL,
  publisher TEXT,
  image TEXT,
  genre TEXT,
  rating REAL,
  released TEXT,
  PRIMARY KEY(chart_id,rank),
  UNIQUE(chart_id,app_id)
);
--> statement-breakpoint
CREATE INDEX app_history ON trending_chart_entries(app_id,chart_id);
--> statement-breakpoint
CREATE TABLE source_runs (
  id TEXT PRIMARY KEY NOT NULL,
  scope TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  status TEXT NOT NULL,
  detail TEXT
);
--> statement-breakpoint
CREATE INDEX run_scope ON source_runs(scope,started_at DESC);
--> statement-breakpoint
CREATE TABLE watches (
  store TEXT NOT NULL, country TEXT NOT NULL, app_id TEXT NOT NULL, title TEXT NOT NULL,
  threshold INTEGER NOT NULL CHECK(threshold BETWEEN 1 AND 100), PRIMARY KEY(store,country,app_id)
);
--> statement-breakpoint
CREATE TABLE keyword_scans (
  id TEXT PRIMARY KEY NOT NULL, store TEXT NOT NULL, country TEXT NOT NULL,
  term TEXT NOT NULL, term_key TEXT NOT NULL, observed_at TEXT NOT NULL, result_json TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX keyword_history ON keyword_scans(store,country,term_key,observed_at DESC);
--> statement-breakpoint
CREATE TABLE review_scans (
  id TEXT PRIMARY KEY NOT NULL, store TEXT NOT NULL,country TEXT NOT NULL,app_id TEXT NOT NULL,
  observed_at TEXT NOT NULL,result_json TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX review_history ON review_scans(store,country,app_id,observed_at DESC);
--> statement-breakpoint
CREATE TABLE opportunities (
 id TEXT PRIMARY KEY NOT NULL,store TEXT NOT NULL,country TEXT NOT NULL,app_id TEXT NOT NULL,
 chart_id TEXT NOT NULL REFERENCES trending_charts(id), title TEXT NOT NULL,hypothesis TEXT NOT NULL,
 owner TEXT NOT NULL,due TEXT NOT NULL, measure TEXT NOT NULL,stop_rule TEXT NOT NULL,
 status TEXT NOT NULL,conclusion TEXT NOT NULL,revision INTEGER NOT NULL,updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE ai_reports (
 id TEXT PRIMARY KEY NOT NULL, chart_id TEXT NOT NULL REFERENCES trending_charts(id),
 provider TEXT NOT NULL, generated_at TEXT NOT NULL, content TEXT NOT NULL
);
