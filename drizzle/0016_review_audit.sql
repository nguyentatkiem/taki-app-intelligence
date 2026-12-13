CREATE TABLE review_audit_decisions (
 evidence_key TEXT NOT NULL,
 revision INTEGER NOT NULL CHECK(revision>0),
 country TEXT NOT NULL, store TEXT NOT NULL, app_id TEXT NOT NULL,
 review_id TEXT NOT NULL, idea_key TEXT NOT NULL, scan_id TEXT NOT NULL,
 evidence_day TEXT NOT NULL, source_text TEXT NOT NULL, source_stars INTEGER NOT NULL,
 stored_topic TEXT NOT NULL, model_topic TEXT NOT NULL, model_match TEXT,
 topic TEXT NOT NULL, relevant INTEGER NOT NULL CHECK(relevant IN (0,1)),
 reason TEXT NOT NULL, reviewer TEXT NOT NULL, decided_at TEXT NOT NULL,
 PRIMARY KEY(evidence_key,revision)
);
--> statement-breakpoint
CREATE INDEX review_audit_scope ON review_audit_decisions(country,store,app_id,idea_key,review_id);
