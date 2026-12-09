CREATE TABLE IF NOT EXISTS platform_student_recovery (
  student_id TEXT PRIMARY KEY NOT NULL REFERENCES platform_student_entries(student_id),
  answer_digest TEXT NOT NULL,
  failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts BETWEEN 0 AND 5),
  requested_at INTEGER
);
