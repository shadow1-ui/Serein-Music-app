-- Apply explicitly to the existing D1 database before deploying the sharing endpoints.
-- Does not alter existing account, library, or session tables.
CREATE TABLE IF NOT EXISTS playlist_shares (id TEXT PRIMARY KEY, uid TEXT NOT NULL, name TEXT NOT NULL, tracks TEXT NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS playlist_shares_uid ON playlist_shares(uid);
