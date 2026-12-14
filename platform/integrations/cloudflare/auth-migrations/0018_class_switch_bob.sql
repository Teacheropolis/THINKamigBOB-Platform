ALTER TABLE platform_class_entry ADD COLUMN switch_bob_enabled INTEGER NOT NULL DEFAULT 0 CHECK (switch_bob_enabled IN (0, 1));
