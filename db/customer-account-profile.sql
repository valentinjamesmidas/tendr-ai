CREATE TABLE IF NOT EXISTS customer_profiles (
 account_id TEXT PRIMARY KEY NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 120),
 ico TEXT NOT NULL CHECK (length(ico) = 8 AND ico NOT GLOB '*[^0-9]*'),
 phone TEXT NOT NULL CHECK (length(phone) = 13 AND substr(phone, 1, 4) = '+420' AND substr(phone, 5) NOT GLOB '*[^0-9]*'),
 privacy_version TEXT NOT NULL,
 privacy_acknowledged_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE INDEX IF NOT EXISTS customer_purchase_requests_account_id ON customer_purchase_requests(account_id);
