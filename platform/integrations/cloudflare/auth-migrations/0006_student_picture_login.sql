CREATE TABLE IF NOT EXISTS platform_class_picture_login (
  class_id TEXT PRIMARY KEY NOT NULL REFERENCES platform_class_entry(class_id),
  enabled INTEGER NOT NULL CHECK (enabled IN (0, 1))
);

CREATE TABLE IF NOT EXISTS platform_student_picture_credentials (
  student_id TEXT PRIMARY KEY NOT NULL REFERENCES platform_student_entries(student_id),
  picture_hash TEXT NOT NULL,
  failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts BETWEEN 0 AND 5)
);
