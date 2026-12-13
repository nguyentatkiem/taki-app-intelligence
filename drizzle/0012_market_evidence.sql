CREATE TABLE IF NOT EXISTS market_assets (
  store TEXT NOT NULL, app_id TEXT NOT NULL, country TEXT NOT NULL, provider TEXT NOT NULL,
  external_id TEXT NOT NULL, kind TEXT NOT NULL, observed_day TEXT NOT NULL, step INTEGER,
  journey TEXT NOT NULL, label TEXT NOT NULL, source_url TEXT NOT NULL, media_url TEXT NOT NULL,
  date_basis TEXT NOT NULL, captured_at TEXT NOT NULL,
  PRIMARY KEY (store,app_id,country,provider,kind,external_id,observed_day)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS market_assets_scope ON market_assets(store,country,observed_day DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS market_monthly (
  store TEXT NOT NULL, app_id TEXT NOT NULL, country TEXT NOT NULL, provider TEXT NOT NULL,
  period TEXT NOT NULL, metric TEXT NOT NULL, currency TEXT NOT NULL, point REAL, low REAL, high REAL,
  confidence TEXT NOT NULL, method TEXT NOT NULL, source_url TEXT NOT NULL, collected_at TEXT NOT NULL,
  PRIMARY KEY(store,app_id,country,provider,period,metric,currency)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS market_monthly_scope ON market_monthly(store,country,period DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS market_provider_receipts (
  request_key TEXT PRIMARY KEY, started_at TEXT NOT NULL, completed_at TEXT, outcome TEXT, owner TEXT NOT NULL
);
