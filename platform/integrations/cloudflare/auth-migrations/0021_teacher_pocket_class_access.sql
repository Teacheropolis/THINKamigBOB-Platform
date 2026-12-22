-- Staging only; review numbering when integrating with the current platform.
CREATE TABLE IF NOT EXISTS teacher_pocket_access (
  code_hash TEXT PRIMARY KEY NOT NULL,
  challenge TEXT NOT NULL,
  parent_hash TEXT NOT NULL REFERENCES platform_sessions(session_hash) ON DELETE CASCADE,
  code_expires_at INTEGER NOT NULL,
  consumed_at INTEGER,
  access_hash TEXT UNIQUE,
  access_expires_at INTEGER
);
CREATE INDEX IF NOT EXISTS teacher_pocket_access_parent ON teacher_pocket_access(parent_hash);
CREATE INDEX IF NOT EXISTS teacher_pocket_access_expiry ON teacher_pocket_access(code_expires_at, access_expires_at);
