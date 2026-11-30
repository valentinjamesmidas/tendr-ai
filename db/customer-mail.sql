CREATE TABLE IF NOT EXISTS customer_mail_oauth_states (
 state_hash TEXT PRIMARY KEY NOT NULL,
 account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 provider TEXT NOT NULL CHECK (provider IN ('gmail', 'outlook')),
 verifier_secret TEXT NOT NULL,
 claimed INTEGER NOT NULL DEFAULT 0 CHECK (claimed IN (0, 1)),
 expires_at INTEGER NOT NULL
) STRICT;

CREATE INDEX IF NOT EXISTS customer_mail_oauth_states_expiry ON customer_mail_oauth_states(expires_at);
CREATE UNIQUE INDEX IF NOT EXISTS customer_mail_oauth_states_account_provider ON customer_mail_oauth_states(account_id, provider);

CREATE TABLE IF NOT EXISTS customer_mail_connections (
 account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 provider TEXT NOT NULL CHECK (provider IN ('gmail', 'outlook')),
 token_secret TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 PRIMARY KEY (account_id, provider)
) STRICT;

CREATE INDEX IF NOT EXISTS customer_mail_connections_expiry ON customer_mail_connections(expires_at);

CREATE TABLE IF NOT EXISTS customer_mail_submissions (
 account_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 request_id TEXT NOT NULL,
 provider TEXT NOT NULL CHECK (provider IN ('gmail', 'outlook')),
 request_digest TEXT NOT NULL,
 status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'rejected', 'unknown')),
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 PRIMARY KEY (account_id, request_id)
) STRICT;

CREATE INDEX IF NOT EXISTS customer_mail_submissions_created ON customer_mail_submissions(created_at);
CREATE INDEX IF NOT EXISTS customer_mail_submissions_account_created ON customer_mail_submissions(account_id, created_at);
