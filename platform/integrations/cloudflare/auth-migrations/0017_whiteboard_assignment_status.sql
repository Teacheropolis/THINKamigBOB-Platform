ALTER TABLE platform_whiteboard_assignments
  ADD COLUMN status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived'));
