CREATE TABLE rides(
 ride_id SERIAL PRIMARY KEY,
 user_id          INT NOT NULL
  REFERENCES users(user_id) ON DELETE RESTRICT,
 bike_id          INT NOT NULL
  REFERENCES users(user_id) ON DELETE RESTRICT,
 pricing_plan_id  INT NOT NULL
  REFERENCES pricing_plans(pricing_plan_id) ON DELETE RESTRICT,
 unit_price_applied NUMERIC(8,2) NOT NULL
  CHECK (unit_price_applied >= 0),
 start_station_id  INT NOT NULL
  REFERENCES stations(station_id) ON DELETE RESTRICT,
 end_station_id    INT
  REFERENCES stations(station_id) ON DELETE RESTRICT,
 start_time  TIMESTAMP NOT NULL DEFAULT NOW(),
 end_time    TIMESTAMP,
 distance_m  INT CHECK (distance_m IS NULL OR distance_m >=0),
 status      VARCHAR(20) NOT NULL DEFAULT
  CHECK (status IN ('active', 'completed', 'cancelled')),
 unlock_method      VARCHAR(12) NOT NULL
  CHECK (unlock_method IN ('qr', 'bike_code')),
 client_ride_uuid   UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 CONSTRAINT chk_ride_times
  CHECK (end_time IS NULL OR end_time >= start_time),
 CONSTRAINT chk_completed_has_end
  CHECK (status <> 'completed'
   OR (end_time IS NOT NULL AND end_station_id IS NOT NULL))
  );
  CREATE INDEX idx_rides_user_id  ON rides(user_id);
  CREATE INDEX idx_rides_bike_id  ON rides(bike_id);
  CREATE INDEX idx_rides_plan_id  ON rides(pricing_plan_id);
  CREATE UNIQUE INDEX uq_rides_one_active_per_user
   ON rides(user_id) WHERE status = 'active';
  CREATE UNIQUE INDEX uq_rides_one_active_per_bike
   ON rides(bike_id) WHERE status = 'active';