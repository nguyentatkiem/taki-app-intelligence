CREATE TABLE IF NOT EXISTS owned_report_partitions (
  id TEXT PRIMARY KEY,
  report_type TEXT NOT NULL,
  store TEXT NOT NULL,
  period TEXT NOT NULL,
  account_ref TEXT NOT NULL,
  digest TEXT NOT NULL,
  source_rows INTEGER NOT NULL,
  imported_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS owned_daily_metrics (
  report_id TEXT NOT NULL REFERENCES owned_report_partitions(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  region TEXT NOT NULL,
  app_key TEXT NOT NULL,
  store_id TEXT NOT NULL,
  title TEXT NOT NULL,
  metric TEXT NOT NULL,
  unit TEXT NOT NULL,
  value REAL NOT NULL,
  PRIMARY KEY(report_id,day,region,app_key,metric,unit)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS owned_date_filters ON owned_daily_metrics(day,region,app_key,metric);
