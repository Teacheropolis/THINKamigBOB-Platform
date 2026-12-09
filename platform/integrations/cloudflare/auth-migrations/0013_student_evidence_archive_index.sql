CREATE INDEX IF NOT EXISTS platform_mission_work_by_student
  ON platform_mission_work (student_id, kind, saved_at DESC, class_id DESC, entry_id DESC);
