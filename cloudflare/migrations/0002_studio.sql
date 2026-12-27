CREATE TABLE studio_accounts (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT UNIQUE NOT NULL COLLATE NOCASE,
  salt TEXT NOT NULL,
  verifier TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE studio_sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES studio_accounts(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX studio_sessions_expiry ON studio_sessions(expires);
