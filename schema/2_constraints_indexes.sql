-- ============================================================
-- 02_constraints_indexes.sql  |  Smart Bike Rental  |  Milestone 2
-- Run AFTER 01_create_tables.sql. Indexes only; column-level
-- constraints live in 01. One section per table, same order as 01.
-- Note: PRIMARY KEY and UNIQUE already create indexes, so do not
-- re-index those columns (e.g. payments(ride_id) is already the
-- leading column of uq_payments_ride_attempt).
-- ============================================================

-- users
-- (email is UNIQUE -> already indexed)
CREATE INDEX idx_users_token_hash
    ON users(token_hash)
    WHERE token_hash IS NOT NULL;           -- verify-email / reset-password lookups

CREATE INDEX idx_users_role_status
    ON users(role, status);                 -- admin user lists / filters

-- stations
-- (name is UNIQUE -> already indexed)
CREATE INDEX idx_stations_active
    ON stations(station_id)
    WHERE is_active;                        -- map / station list shows active only

-- payment_methods
-- (gateway_token is UNIQUE -> already indexed)
CREATE INDEX idx_payment_methods_user
    ON payment_methods(user_id);

-- at most one default payment method per user
CREATE UNIQUE INDEX uq_payment_methods_one_default_per_user
    ON payment_methods(user_id)
    WHERE is_default;

-- pricing_plans
CREATE INDEX idx_pricing_plans_created_by
    ON pricing_plans(created_by);

CREATE INDEX idx_pricing_plans_lookup
    ON pricing_plans(rider_category, duration_type)
    WHERE is_active;                        -- "which plan applies to this rider"

-- bikes
CREATE INDEX idx_bikes_current_station ON bikes(current_station_id);
CREATE INDEX idx_bikes_status          ON bikes(status);

-- notifications
CREATE INDEX idx_notifications_user_sent
    ON notifications(user_id, sent_at DESC);   -- a user's inbox, newest first

CREATE INDEX idx_notifications_unread
    ON notifications(user_id)
    WHERE read_at IS NULL;                     -- unread badge count

-- rides
CREATE INDEX idx_rides_user_id        ON rides(user_id);
CREATE INDEX idx_rides_bike_id        ON rides(bike_id);
CREATE INDEX idx_rides_plan_id        ON rides(pricing_plan_id);
CREATE INDEX idx_rides_start_station  ON rides(start_station_id);
CREATE INDEX idx_rides_end_station    ON rides(end_station_id);
CREATE INDEX idx_rides_start_time     ON rides(start_time);

-- business rule: one active ride per rider and per bike
CREATE UNIQUE INDEX uq_rides_one_active_per_user
    ON rides(user_id) WHERE status = 'active';
CREATE UNIQUE INDEX uq_rides_one_active_per_bike
    ON rides(bike_id) WHERE status = 'active';

-- bike_admin_actions
CREATE INDEX idx_bike_admin_actions_bike
    ON bike_admin_actions(bike_id);
CREATE INDEX idx_bike_admin_actions_admin
    ON bike_admin_actions(admin_id);
CREATE INDEX idx_bike_admin_actions_from_station
    ON bike_admin_actions(from_station_id) WHERE from_station_id IS NOT NULL;
CREATE INDEX idx_bike_admin_actions_to_station
    ON bike_admin_actions(to_station_id)   WHERE to_station_id   IS NOT NULL;
CREATE INDEX idx_bike_admin_actions_performed_at
    ON bike_admin_actions(performed_at);

-- payments
CREATE INDEX idx_payments_method
    ON payments(payment_method_id);

CREATE INDEX idx_payments_outstanding
    ON payments(status)
    WHERE status = 'outstanding';

CREATE INDEX idx_payments_created_at
    ON payments(created_at);

-- bike_reports
CREATE INDEX idx_bike_reports_bike
    ON bike_reports(bike_id);
CREATE INDEX idx_bike_reports_reporter
    ON bike_reports(reporter_id);
CREATE INDEX idx_bike_reports_ride
    ON bike_reports(ride_id)     WHERE ride_id     IS NOT NULL;
CREATE INDEX idx_bike_reports_assigned_to
    ON bike_reports(assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX idx_bike_reports_reviewed_by
    ON bike_reports(reviewed_by) WHERE reviewed_by IS NOT NULL;
CREATE INDEX idx_bike_reports_status
    ON bike_reports(status)      WHERE status IN ('open', 'assigned', 'in_progress');
CREATE INDEX idx_bike_reports_created_at
    ON bike_reports(created_at);
