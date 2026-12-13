ALTER TABLE scan_settings ADD COLUMN interval_days INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE trending_charts ADD COLUMN ingestion TEXT NOT NULL DEFAULT 'direct';
