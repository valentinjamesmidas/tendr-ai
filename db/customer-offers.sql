CREATE TABLE IF NOT EXISTS customer_offers (
 id TEXT PRIMARY KEY NOT NULL,
 account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 reference TEXT NOT NULL,
 title TEXT NOT NULL,
 report_json TEXT NOT NULL CHECK (json_valid(report_json)),
 draft TEXT NOT NULL,
 completed_json TEXT NOT NULL CHECK (json_valid(completed_json)),
 revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 updated_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE INDEX IF NOT EXISTS customer_offers_owner_updated
 ON customer_offers(account_id, updated_at DESC, id);
