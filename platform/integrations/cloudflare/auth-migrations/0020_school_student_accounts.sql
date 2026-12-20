-- Schools must be provisioned and teachers verified by the platform operator.
CREATE TABLE platform_schools (
  school_id TEXT PRIMARY KEY NOT NULL,
  school_name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE platform_school_teachers (
  teacher_id TEXT PRIMARY KEY NOT NULL,
  school_id TEXT NOT NULL REFERENCES platform_schools(school_id),
  status TEXT NOT NULL CHECK(status IN ('active','inactive'))
);
CREATE TABLE platform_school_students (
  school_student_id TEXT PRIMARY KEY NOT NULL,
  school_id TEXT NOT NULL REFERENCES platform_schools(school_id),
  display_label TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  code_encrypted TEXT NOT NULL,
  code_failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK(code_failed_attempts BETWEEN 0 AND 5),
  picture_hash TEXT,
  picture_encrypted TEXT,
  picture_failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK(picture_failed_attempts BETWEEN 0 AND 5),
  claimed_at INTEGER,
  created_at INTEGER NOT NULL,
  UNIQUE(school_id, code_hash)
);
CREATE TABLE platform_school_student_links (
  token_hash TEXT PRIMARY KEY NOT NULL,
  school_student_id TEXT NOT NULL REFERENCES platform_school_students(school_student_id),
  expires_at INTEGER NOT NULL,
  consumed_by TEXT
);
ALTER TABLE platform_class_entry ADD COLUMN school_id TEXT REFERENCES platform_schools(school_id);
ALTER TABLE platform_student_entries ADD COLUMN school_student_id TEXT REFERENCES platform_school_students(school_student_id);
CREATE UNIQUE INDEX platform_school_student_one_roster_entry
  ON platform_student_entries(class_id, school_student_id) WHERE school_student_id IS NOT NULL;
CREATE TRIGGER platform_school_student_insert_scope BEFORE INSERT ON platform_student_entries
WHEN NEW.school_student_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM platform_school_students a JOIN platform_class_entry c ON c.school_id = a.school_id
  WHERE a.school_student_id = NEW.school_student_id AND c.class_id = NEW.class_id
)
BEGIN SELECT RAISE(ABORT, 'school-student-scope-conflict'); END;
CREATE TRIGGER platform_school_student_update_scope BEFORE UPDATE OF class_id, school_student_id ON platform_student_entries
WHEN NEW.school_student_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM platform_school_students a JOIN platform_class_entry c ON c.school_id = a.school_id
  WHERE a.school_student_id = NEW.school_student_id AND c.class_id = NEW.class_id
)
BEGIN SELECT RAISE(ABORT, 'school-student-scope-conflict'); END;
-- Existing classes remain unlinked until an authorized teacher explicitly adopts them.
-- Both sign-in options become available; existing secrets and student records are untouched.
UPDATE platform_class_entry SET picture_required = 0;
INSERT INTO platform_class_picture_login(class_id, enabled)
  SELECT class_id, 1 FROM platform_class_entry WHERE 1
  ON CONFLICT(class_id) DO UPDATE SET enabled = 1;
CREATE TRIGGER platform_school_class_requires_student_account BEFORE INSERT ON platform_student_entries
WHEN NEW.school_student_id IS NULL AND EXISTS (SELECT 1 FROM platform_class_entry WHERE class_id=NEW.class_id AND school_id IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'school-student-scope-conflict'); END;
