ALTER TABLE platform_student_entries ADD COLUMN bob_name TEXT;
ALTER TABLE platform_class_entry ADD COLUMN sign_in_name TEXT NOT NULL DEFAULT 'roster'
  CHECK (sign_in_name IN ('roster', 'bob'));
