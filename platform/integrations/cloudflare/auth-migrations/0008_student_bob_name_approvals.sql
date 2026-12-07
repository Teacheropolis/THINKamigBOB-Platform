CREATE TABLE IF NOT EXISTS platform_student_bob_name_requests (
  student_id TEXT PRIMARY KEY NOT NULL REFERENCES platform_student_entries(student_id),
  first_choice_id TEXT,
  request_id TEXT,
  requested_name TEXT,
  current_name TEXT
);

CREATE TABLE IF NOT EXISTS platform_student_word_code_attempts (
  student_id TEXT PRIMARY KEY NOT NULL REFERENCES platform_student_entries(student_id),
  failed_attempts INTEGER NOT NULL CHECK (failed_attempts BETWEEN 0 AND 5)
);

ALTER TABLE platform_student_entries ADD COLUMN code_word_hash TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS platform_student_code_words_class
  ON platform_student_entries (class_id, code_word_hash) WHERE code_word_hash IS NOT NULL;
