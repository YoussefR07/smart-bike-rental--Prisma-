-- ============================================================
-- 01_create_tables.sql  |  Smart Bike Rental  |  Milestone 2
-- Database: smart_bike_rental  |  PostgreSQL 13+ (gen_random_uuid)
-- 10 tables, created in dependency order: a table may only
-- reference tables defined ABOVE it.
-- All column-level constraints (PK, FK, NOT NULL, UNIQUE, CHECK,
-- DEFAULT) live here. Indexes live in 02_constraints_indexes.sql.
-- Conventions: SERIAL PRIMARY KEY, TIMESTAMP DEFAULT NOW(),
--   constraint prefixes chk_ / uq_ / fk_, index prefix idx_.
-- ============================================================

-- Re-runnable: drop in REVERSE dependency order.
DROP TABLE IF EXISTS ride_ratings        CASCADE;
DROP TABLE IF EXISTS reservations        CASCADE;
DROP TABLE IF EXISTS subscriptions       CASCADE;
DROP TABLE IF EXISTS favorite_stations   CASCADE;
DROP TABLE IF EXISTS payments            CASCADE;
DROP TABLE IF EXISTS bike_reports        CASCADE;
DROP TABLE IF EXISTS bike_admin_actions  CASCADE;
DROP TABLE IF EXISTS rides               CASCADE;
DROP TABLE IF EXISTS notifications       CASCADE;
DROP TABLE IF EXISTS bikes               CASCADE;
DROP TABLE IF EXISTS pricing_plans       CASCADE;
DROP TABLE IF EXISTS payment_methods     CASCADE;
DROP TABLE IF EXISTS stations            CASCADE;
DROP TABLE IF EXISTS users               CASCADE;


-- ------------------------------------------------------------
-- LEVEL 0: no outgoing foreign keys
-- ------------------------------------------------------------

-- users: riders, admins and company accounts
CREATE TABLE users (
    user_id             SERIAL       PRIMARY KEY,
    email               VARCHAR(255) NOT NULL UNIQUE,
    password_hash       VARCHAR(255) NOT NULL,
    full_name           VARCHAR(100) NOT NULL,
    role                VARCHAR(10)  NOT NULL DEFAULT 'rider'
                        CHECK (role IN ('rider', 'admin', 'company')),
    affiliation         VARCHAR(10)  NOT NULL DEFAULT 'other'
                        CHECK (affiliation IN ('student', 'staff', 'other')),
    verification_status VARCHAR(10)  NOT NULL DEFAULT 'pending'
                        CHECK (verification_status IN ('pending', 'verified', 'failed')),
    status              VARCHAR(10)  NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'active', 'suspended')),
    email_verified_at   TIMESTAMP,
    token_hash          VARCHAR(255),
    token_purpose       VARCHAR(20)
                        CHECK (token_purpose IN ('email_verification', 'password_reset')),
    token_expires_at    TIMESTAMP,
    created_at          TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- stations: physical docking stations
-- Referenced by: bikes.current_station_id,
--   rides.start_station_id / end_station_id,
--   bike_admin_actions.from_station_id / to_station_id.
CREATE TABLE stations (
    station_id          SERIAL        PRIMARY KEY,
    name                VARCHAR(100)  NOT NULL UNIQUE,
    latitude            NUMERIC(9,6)  NOT NULL
                        CHECK (latitude BETWEEN -90 AND 90),
    longitude           NUMERIC(9,6)  NOT NULL
                        CHECK (longitude BETWEEN -180 AND 180),
    dock_capacity       INT           NOT NULL CHECK (dock_capacity > 0),
    min_bikes_threshold INT           NOT NULL DEFAULT 0
                        CHECK (min_bikes_threshold >= 0),
    max_bikes_threshold INT           NOT NULL
                        CHECK (max_bikes_threshold >= 0),
    is_active           BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMP     NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_station_thresholds
        CHECK (min_bikes_threshold <= max_bikes_threshold
               AND max_bikes_threshold <= dock_capacity)
);


-- ------------------------------------------------------------
-- LEVEL 1: reference level-0 tables only
-- ------------------------------------------------------------

-- payment_methods: saved payment methods (cards, wallets) owned by a user
CREATE TABLE payment_methods (
    payment_method_id SERIAL       PRIMARY KEY,
    user_id           INT          NOT NULL,
    method_type       VARCHAR(12)  NOT NULL,
    gateway_token     VARCHAR(255) NOT NULL UNIQUE,
    brand             VARCHAR(30),
    last4             CHAR(4),
    is_default        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMP    NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_payment_methods_type
        CHECK (method_type IN ('card', 'wallet', 'bank')),
    CONSTRAINT chk_payment_methods_last4
        CHECK (last4 IS NULL OR last4 ~ '^[0-9]{4}$'),

    -- ON DELETE RESTRICT: a user with saved payment methods can't be deleted,
    -- so payment history stays linked to a valid card record
    CONSTRAINT fk_payment_methods_user
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT
);

-- pricing_plans: plans/prices configured by admins (users)
CREATE TABLE pricing_plans (
    pricing_plan_id      SERIAL        PRIMARY KEY,
    name                 VARCHAR(60)   NOT NULL,
    duration_type        VARCHAR(10)   NOT NULL,
    rider_category       VARCHAR(10)   NOT NULL,
    price                NUMERIC(8,2)  NOT NULL,
    discount_percent     NUMERIC(5,2)  NOT NULL DEFAULT 0,
    discount_valid_until DATE,
    is_active            BOOLEAN       NOT NULL DEFAULT TRUE,
    created_by           INT           NOT NULL,
    created_at           TIMESTAMP     NOT NULL DEFAULT NOW(),

    -- adjust the allowed values to match your backlog
    CONSTRAINT chk_pricing_plans_duration
        CHECK (duration_type IN ('per_ride', 'daily', 'weekly', 'monthly')),
    CONSTRAINT chk_pricing_plans_category
        CHECK (rider_category IN ('student', 'staff', 'other')),
    CONSTRAINT chk_pricing_plans_price
        CHECK (price >= 0),
    CONSTRAINT chk_pricing_plans_discount
        CHECK (discount_percent BETWEEN 0 AND 100),

    -- ON DELETE RESTRICT: an admin who configured plans can't be deleted,
    -- so every plan keeps a valid creator.
    CONSTRAINT fk_pricing_plans_created_by
        FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE RESTRICT
);

-- bikes: the physical fleet
-- current_station_id is NULL while a bike is out on a ride (not docked).
CREATE TABLE bikes (
    bike_id            SERIAL        PRIMARY KEY,
    bike_code          CHAR(4)       NOT NULL UNIQUE,
    qr_code            VARCHAR(100)  NOT NULL UNIQUE,
    status             VARCHAR(12)   NOT NULL DEFAULT 'available',
    current_station_id INT           NULL,
    created_at         TIMESTAMP     NOT NULL DEFAULT NOW(),

    -- Allowed bike states (adjust to match your backlog)
    CONSTRAINT chk_bikes_status
        CHECK (status IN ('available', 'in_use', 'maintenance', 'reserved', 'retired')),

    -- bike_code must be exactly 4 letters/digits
    CONSTRAINT chk_bikes_code_format
        CHECK (bike_code ~ '^[A-Za-z0-9]{4}$'),

    -- ON DELETE RESTRICT: a station that still houses bikes cannot be deleted
    -- (stations are deactivated via is_active instead), so bikes are never
    -- silently orphaned or lost.
    CONSTRAINT fk_bikes_current_station
        FOREIGN KEY (current_station_id)
        REFERENCES stations(station_id)
        ON DELETE RESTRICT
);

-- notifications: messages sent to a user
CREATE TABLE notifications (
    notification_id SERIAL       PRIMARY KEY,
    user_id         INT          NOT NULL,
    type            VARCHAR(20)  NOT NULL,
    body            TEXT         NOT NULL,
    sent_at         TIMESTAMP    NOT NULL DEFAULT NOW(),
    read_at         TIMESTAMP,

    -- type must be one of a fixed set of values
    CONSTRAINT chk_notifications_type
        CHECK (type IN ('info', 'warning', 'alert', 'message')),
    -- a notification can't be read before it was sent
    CONSTRAINT chk_notifications_read_after_sent
        CHECK (read_at IS NULL OR read_at >= sent_at),
    -- body can't be just blank spaces
    CONSTRAINT chk_notifications_body_not_blank
        CHECK (length(trim(body)) > 0),

    -- ON DELETE CASCADE: notifications have no meaning without their
    -- recipient, so they are removed together with the user.
    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);


-- ------------------------------------------------------------
-- LEVEL 2
-- ------------------------------------------------------------

-- rides: one row per rental of a bike by a rider
CREATE TABLE rides (
    ride_id            SERIAL        PRIMARY KEY,
    user_id            INT           NOT NULL,
    bike_id            INT           NOT NULL,
    pricing_plan_id    INT           NOT NULL,
    unit_price_applied NUMERIC(8,2)  NOT NULL,   -- price snapshot at ride time
    start_station_id   INT           NOT NULL,
    end_station_id     INT,                      -- NULL until the ride ends
    start_time         TIMESTAMP     NOT NULL DEFAULT NOW(),
    end_time           TIMESTAMP,
    distance_m         INT,
    status             VARCHAR(20)   NOT NULL DEFAULT 'active',
    unlock_method      VARCHAR(12)   NOT NULL,
    client_ride_uuid   UUID          NOT NULL UNIQUE DEFAULT gen_random_uuid(),

    CONSTRAINT chk_rides_price
        CHECK (unit_price_applied >= 0),
    CONSTRAINT chk_rides_distance
        CHECK (distance_m IS NULL OR distance_m >= 0),
    CONSTRAINT chk_rides_status
        CHECK (status IN ('active', 'completed', 'cancelled')),
    CONSTRAINT chk_rides_unlock_method
        CHECK (unlock_method IN ('qr', 'bike_code')),
    CONSTRAINT chk_ride_times
        CHECK (end_time IS NULL OR end_time >= start_time),
    CONSTRAINT chk_completed_has_end
        CHECK (status <> 'completed'
               OR (end_time IS NOT NULL AND end_station_id IS NOT NULL)),

    -- ON DELETE RESTRICT on every FK: ride history is a financial/audit
    -- record, so users, bikes, plans and stations used by a ride can't be
    -- deleted (deactivate/retire them instead).
    CONSTRAINT fk_rides_user
        FOREIGN KEY (user_id)          REFERENCES users(user_id)                ON DELETE RESTRICT,
    CONSTRAINT fk_rides_bike
        FOREIGN KEY (bike_id)          REFERENCES bikes(bike_id)                ON DELETE RESTRICT,
    CONSTRAINT fk_rides_pricing_plan
        FOREIGN KEY (pricing_plan_id)  REFERENCES pricing_plans(pricing_plan_id) ON DELETE RESTRICT,
    CONSTRAINT fk_rides_start_station
        FOREIGN KEY (start_station_id) REFERENCES stations(station_id)          ON DELETE RESTRICT,
    CONSTRAINT fk_rides_end_station
        FOREIGN KEY (end_station_id)   REFERENCES stations(station_id)          ON DELETE RESTRICT
);

-- bike_admin_actions: audit log of admin operations on bikes
CREATE TABLE bike_admin_actions (
    bike_admin_action_id SERIAL       PRIMARY KEY,
    bike_id              INT          NOT NULL,
    admin_id             INT          NOT NULL,
    action               VARCHAR(10)  NOT NULL,
    from_station_id      INT,
    to_station_id        INT,
    performed_at         TIMESTAMP    NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_bike_admin_actions_action
        CHECK (action IN ('relocate', 'maintain', 'retire', 'restore')),
    -- a relocation must name its destination and actually move the bike
    CONSTRAINT chk_bike_admin_actions_relocate
        CHECK (action <> 'relocate'
               OR (to_station_id IS NOT NULL
                   AND from_station_id IS DISTINCT FROM to_station_id)),

    -- ON DELETE RESTRICT on every FK: this is an audit log, so the bike,
    -- the admin and the stations it mentions must stay.
    CONSTRAINT fk_bike_admin_actions_bike
        FOREIGN KEY (bike_id)         REFERENCES bikes(bike_id)       ON DELETE RESTRICT,
    CONSTRAINT fk_bike_admin_actions_admin
        FOREIGN KEY (admin_id)        REFERENCES users(user_id)       ON DELETE RESTRICT,
    CONSTRAINT fk_bike_admin_actions_from_station
        FOREIGN KEY (from_station_id) REFERENCES stations(station_id) ON DELETE RESTRICT,
    CONSTRAINT fk_bike_admin_actions_to_station
        FOREIGN KEY (to_station_id)   REFERENCES stations(station_id) ON DELETE RESTRICT
);


-- ------------------------------------------------------------
-- LEVEL 3
-- ------------------------------------------------------------

-- payments: one row per payment attempt for a ride
-- (needs rides and payment_methods to exist above this line)
CREATE TABLE payments (
    payment_id          SERIAL        PRIMARY KEY,
    ride_id             INT           NOT NULL,
    payment_method_id   INT           NOT NULL,
    amount              NUMERIC(8,2)  NOT NULL
                        CHECK (amount > 0),
    status              VARCHAR(20)   NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'succeeded', 'failed',
                                          'outstanding', 'settled')),
    attempt_no          INT           NOT NULL DEFAULT 1
                        CHECK (attempt_no > 0),
    gateway_reference   VARCHAR(100)  UNIQUE,
    created_at          TIMESTAMP     NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_payments_ride_attempt
        UNIQUE (ride_id, attempt_no),

    -- ON DELETE RESTRICT: payment records must never disappear with
    -- the ride or the card they were made with.
    CONSTRAINT fk_payments_ride
        FOREIGN KEY (ride_id)           REFERENCES rides(ride_id)                      ON DELETE RESTRICT,
    CONSTRAINT fk_payments_method
        FOREIGN KEY (payment_method_id) REFERENCES payment_methods(payment_method_id)  ON DELETE RESTRICT
);

-- bike_reports: fault/damage reports filed by riders, handled by admins
CREATE TABLE bike_reports (
    bike_report_id  SERIAL        PRIMARY KEY,
    bike_id         INT           NOT NULL,
    reporter_id     INT           NOT NULL,
    ride_id         INT,                       -- optional: ride during which it happened
    report_type     VARCHAR(12)   NOT NULL,
    category        VARCHAR(20)   NOT NULL,
    description     TEXT          NOT NULL,
    photo_url       VARCHAR(500),
    status          VARCHAR(12)   NOT NULL DEFAULT 'open',
    assigned_to     INT,                       -- admin handling the report
    reviewed_by     INT,                       -- admin who reviewed it
    created_at      TIMESTAMP     NOT NULL DEFAULT NOW(),
    resolved_at     TIMESTAMP,

    -- adjust the allowed values to match your backlog
    CONSTRAINT chk_bike_reports_type
        CHECK (report_type IN ('damage', 'malfunction', 'theft', 'other')),
    CONSTRAINT chk_bike_reports_category
        CHECK (category IN ('brakes', 'tires', 'chain', 'lights', 'seat', 'frame', 'other')),
    CONSTRAINT chk_bike_reports_status
        CHECK (status IN ('open', 'assigned', 'in_progress', 'resolved', 'rejected')),
    CONSTRAINT chk_bike_reports_description
        CHECK (length(trim(description)) > 0),
    CONSTRAINT chk_bike_reports_resolved_after_created
        CHECK (resolved_at IS NULL OR resolved_at >= created_at),
    -- a closed report must carry its closing time
    CONSTRAINT chk_bike_reports_closed_has_time
        CHECK (status NOT IN ('resolved', 'rejected') OR resolved_at IS NOT NULL),

    -- ON DELETE RESTRICT (bike, reporter): the report is the evidence for
    -- the bike's repair history, so neither may be deleted.
    -- ON DELETE SET NULL (ride, assigned_to, reviewed_by): these links are
    -- optional; the report stays valid if they disappear.
    CONSTRAINT fk_bike_reports_bike
        FOREIGN KEY (bike_id)     REFERENCES bikes(bike_id)  ON DELETE RESTRICT,
    CONSTRAINT fk_bike_reports_reporter
        FOREIGN KEY (reporter_id) REFERENCES users(user_id)  ON DELETE RESTRICT,
    CONSTRAINT fk_bike_reports_ride
        FOREIGN KEY (ride_id)     REFERENCES rides(ride_id)  ON DELETE SET NULL,
    CONSTRAINT fk_bike_reports_assigned_to
        FOREIGN KEY (assigned_to) REFERENCES users(user_id)  ON DELETE SET NULL,
    CONSTRAINT fk_bike_reports_reviewed_by
        FOREIGN KEY (reviewed_by) REFERENCES users(user_id)  ON DELETE SET NULL
);
