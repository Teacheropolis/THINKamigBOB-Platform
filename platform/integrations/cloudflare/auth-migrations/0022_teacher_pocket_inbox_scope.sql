-- Separate consent, never implicitly upgrade an existing class-only grant.
ALTER TABLE teacher_pocket_access ADD COLUMN scope TEXT NOT NULL DEFAULT 'classes:read'
  CHECK (scope IN ('classes:read','classes:read inbox:read'));
