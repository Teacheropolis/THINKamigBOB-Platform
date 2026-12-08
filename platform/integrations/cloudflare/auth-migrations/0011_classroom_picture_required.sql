ALTER TABLE platform_class_entry
  ADD COLUMN picture_required INTEGER NOT NULL DEFAULT 0 CHECK (picture_required IN (0, 1));
