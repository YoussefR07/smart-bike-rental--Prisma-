-- 04_m3_alterations.sql | Milestone 3
-- Run AFTER 01, 02, 03. Run once.
BEGIN;

ALTER TABLE bikes
  ADD COLUMN IF NOT EXISTS lock_state VARCHAR(10) NOT NULL DEFAULT 'LOCKED',
  ADD COLUMN IF NOT EXISTS lat NUMERIC(9,6),
  ADD COLUMN IF NOT EXISTS lng NUMERIC(9,6),
  ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMPTZ;

ALTER TABLE bikes
  ADD CONSTRAINT chk_bikes_lock_state CHECK (lock_state IN ('LOCKED','UNLOCKED')),
  ADD CONSTRAINT chk_bikes_lat CHECK (lat BETWEEN -90 AND 90),
  ADD CONSTRAINT chk_bikes_lng CHECK (lng BETWEEN -180 AND 180);

ALTER TABLE rides
  ADD COLUMN IF NOT EXISTS co2_saved_g     NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS calories_burned NUMERIC(10,2),
  ALTER COLUMN start_time TYPE TIMESTAMPTZ USING start_time AT TIME ZONE 'Africa/Cairo',
  ALTER COLUMN end_time   TYPE TIMESTAMPTZ USING end_time   AT TIME ZONE 'Africa/Cairo';

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS phone VARCHAR(20);

-- bikes already out on a ride in the seed data must be unlocked
UPDATE bikes SET lock_state = 'UNLOCKED' WHERE status = 'in_use';

COMMIT;


