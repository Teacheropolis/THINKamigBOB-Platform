CREATE TABLE IF NOT EXISTS platform_whiteboard_assignments (
  assignment_id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  title TEXT NOT NULL,
  pages_json TEXT NOT NULL,
  assigned_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS platform_whiteboard_assignments_by_class
  ON platform_whiteboard_assignments(class_id, assigned_at DESC, assignment_id);

CREATE TABLE IF NOT EXISTS platform_whiteboard_student_pages (
  assignment_id TEXT NOT NULL REFERENCES platform_whiteboard_assignments(assignment_id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  page_index INTEGER NOT NULL CHECK (page_index >= 0),
  page_json TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  saved_at INTEGER NOT NULL,
  PRIMARY KEY (assignment_id, student_id, page_index)
);
