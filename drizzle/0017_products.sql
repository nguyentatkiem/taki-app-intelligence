CREATE TABLE product_links (
  id TEXT PRIMARY KEY NOT NULL,
  ios_id TEXT NOT NULL,
  android_id TEXT NOT NULL,
  name TEXT NOT NULL,
  basis TEXT NOT NULL,
  country TEXT NOT NULL,
  confirmed_at TEXT NOT NULL,
  revoked_at TEXT
);
--> statement-breakpoint
CREATE UNIQUE INDEX product_active_ios ON product_links(ios_id) WHERE revoked_at IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX product_active_android ON product_links(android_id) WHERE revoked_at IS NULL;
