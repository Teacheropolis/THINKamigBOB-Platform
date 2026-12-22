-- Existing read-only grants remain read-only; new explicit consent is required.
ALTER TABLE teacher_pocket_access ADD COLUMN reply_allowed INTEGER NOT NULL DEFAULT 0
  CHECK (reply_allowed IN (0,1));
