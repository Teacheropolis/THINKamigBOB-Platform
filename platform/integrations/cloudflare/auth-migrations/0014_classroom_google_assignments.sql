CREATE TABLE IF NOT EXISTS platform_google_assignments (
  class_id TEXT NOT NULL REFERENCES platform_class_entry(class_id),
  student_id TEXT NOT NULL REFERENCES platform_student_entries(student_id),
  project_url TEXT NOT NULL,
  title TEXT NOT NULL,
  assigned_at INTEGER NOT NULL,
  resource_query TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (class_id, student_id, project_url),
  UNIQUE (project_url)
);
CREATE INDEX IF NOT EXISTS platform_google_assignments_class_time
  ON platform_google_assignments (class_id, assigned_at DESC);
