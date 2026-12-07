CREATE TABLE IF NOT EXISTS platform_mission_settings (
  class_id TEXT PRIMARY KEY REFERENCES platform_class_entry(class_id),
  settings_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS platform_mission_work (
  class_id TEXT NOT NULL REFERENCES platform_class_entry(class_id),
  student_id TEXT NOT NULL REFERENCES platform_student_entries(student_id),
  entry_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('evidence', 'captains-log')),
  saved_at INTEGER NOT NULL,
  content_json TEXT NOT NULL,
  PRIMARY KEY (class_id, student_id, entry_id)
);

CREATE INDEX IF NOT EXISTS platform_mission_work_by_class
  ON platform_mission_work (class_id, kind, saved_at DESC);
