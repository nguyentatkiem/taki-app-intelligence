CREATE TABLE coverage_plan_days (
  day TEXT PRIMARY KEY,
  recorded_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE coverage_due_scopes (
  day TEXT NOT NULL REFERENCES coverage_plan_days(day),
  scope TEXT NOT NULL,
  store TEXT NOT NULL,
  country TEXT NOT NULL,
  collection TEXT NOT NULL,
  category TEXT NOT NULL,
  PRIMARY KEY(day,scope)
);
--> statement-breakpoint
CREATE INDEX coverage_scope_day ON coverage_due_scopes(scope,day);
