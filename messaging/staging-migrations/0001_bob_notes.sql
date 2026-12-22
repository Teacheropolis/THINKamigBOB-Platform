-- Isolated Teacher Pocket staging notes DB ONLY. Same tables as Bobiscool.
CREATE TABLE IF NOT EXISTS bob_notes (
 id TEXT PRIMARY KEY, classroom TEXT NOT NULL, student TEXT NOT NULL, created INTEGER NOT NULL,
 mood TEXT NOT NULL, note TEXT NOT NULL, priority INTEGER NOT NULL, automatic TEXT NOT NULL,
 reviewed INTEGER DEFAULT 0, seen INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS bob_class ON bob_notes(classroom,created);
CREATE INDEX IF NOT EXISTS bob_student ON bob_notes(student,created);
CREATE TABLE IF NOT EXISTS bob_replies (
 id TEXT PRIMARY KEY, parent TEXT NOT NULL REFERENCES bob_notes(id), sent INTEGER NOT NULL,
 teacher TEXT NOT NULL, answer TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS bob_thread ON bob_replies(parent,sent);
