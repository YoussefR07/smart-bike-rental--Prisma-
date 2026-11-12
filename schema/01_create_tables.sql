-- ============================================================
-- 01_create_tables.sql  |  Smart Bike Rental  |  Milestone 2
-- Tables are created in dependency order: a table may only
-- reference tables defined ABOVE it.
-- Conventions: SERIAL PRIMARY KEY, TIMESTAMP DEFAULT NOW(),
--   constraint prefixes chk_ / uq_ / fk_, index prefix idx_.
-- ============================================================

-- Re-runnable: drop in REVERSE dependency order.
-- (add each new table here as it is created)
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS stations CASCADE;
DROP TABLE IF EXISTS users    CASCADE;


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

-- TODO payment_methods  (-> users)


-- ------------------------------------------------------------
-- LEVEL 1: reference level-0 tables only
-- ------------------------------------------------------------

-- TODO bikes            (-> stations)


-- ------------------------------------------------------------
-- LEVEL 2
-- ------------------------------------------------------------

-- TODO rides                (-> users, bikes, stations)
-- TODO bike_admin_actions   (-> users, bikes, stations)
-- TODO notifications        (-> users)


-- ------------------------------------------------------------
-- LEVEL 3
-- ------------------------------------------------------------

-- payments: one row per payment attempt for a ride
-- (needs rides and payment_methods to exist above this line)
CREATE TABLE payments (
    payment_id          SERIAL        PRIMARY KEY,
    ride_id             INT           NOT NULL REFERENCES rides(ride_id),
    payment_method_id   INT           NOT NULL REFERENCES payment_methods(payment_method_id),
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
        UNIQUE (ride_id, attempt_no)
);
