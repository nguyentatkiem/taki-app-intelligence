CREATE TABLE factory_editions (
 id TEXT PRIMARY KEY,
 country TEXT NOT NULL, day TEXT NOT NULL, created TEXT NOT NULL, body TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX factory_country_day ON factory_editions(country,day DESC,created DESC);
--> statement-breakpoint
CREATE TABLE factory_projects (
 id TEXT PRIMARY KEY, country TEXT NOT NULL, day TEXT NOT NULL, idea TEXT NOT NULL,
 title TEXT NOT NULL, created TEXT NOT NULL, files TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE factory_repositories (
 query TEXT PRIMARY KEY, fetched TEXT NOT NULL, items TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE factory_estimates (
 id TEXT PRIMARY KEY, country TEXT NOT NULL, store TEXT NOT NULL, app_id TEXT NOT NULL,
 day TEXT NOT NULL, created TEXT NOT NULL, body TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE factory_alerts (
 channel TEXT NOT NULL, country TEXT NOT NULL, day TEXT NOT NULL,
 state TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(channel,country,day)
);
