-- Smart Bike Rental - bike_admin_actions
-- Matches the seven columns in docs/erd.drawio.
-- Run AFTER users, stations and bikes have been created.
-- The team should merge this table into 01_create_tables.sql after bikes
-- and merge its indexes into 02_constraints_indexes.sql.

CREATE TABLE bike_admin_actions (
    bike_admin_action_id SERIAL        PRIMARY KEY,
    bike_id              INT           NOT NULL,
    admin_id             INT           NOT NULL,
    action               VARCHAR(10)   NOT NULL,
    from_station_id      INT,
    to_station_id        INT,
    performed_at         TIMESTAMP     NOT NULL DEFAULT NOW(),

    -- Require a meaningful action; the backlog must define the allowed names
    -- before adding a fixed list. VARCHAR(10) matches the current ERD.
    CONSTRAINT chk_bike_admin_actions_action
        CHECK (LENGTH(BTRIM(action)) > 0),

    -- RESTRICT preserves the bike's audit history; retire bikes instead.
    CONSTRAINT fk_bike_admin_actions_bike
        FOREIGN KEY (bike_id) REFERENCES bikes(bike_id) ON DELETE RESTRICT,

    -- RESTRICT preserves who performed each action; suspend users instead.
    -- This FK checks that the user exists, not that users.role = 'admin'.
    -- Role authorization must be enforced separately when recording an action.
    CONSTRAINT fk_bike_admin_actions_admin
        FOREIGN KEY (admin_id) REFERENCES users(user_id) ON DELETE RESTRICT,

    -- Both stations are optional as shown in the ERD. RESTRICT preserves
    -- historical locations; deactivate referenced stations instead of deleting.
    CONSTRAINT fk_bike_admin_actions_from_station
        FOREIGN KEY (from_station_id) REFERENCES stations(station_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_bike_admin_actions_to_station
        FOREIGN KEY (to_station_id) REFERENCES stations(station_id)
        ON DELETE RESTRICT
);

-- Bike/admin history ordered by time; leading FK columns also support joins.
CREATE INDEX idx_bike_admin_actions_bike_time
    ON bike_admin_actions (bike_id, performed_at);
CREATE INDEX idx_bike_admin_actions_admin_time
    ON bike_admin_actions (admin_id, performed_at);
CREATE INDEX idx_bike_admin_actions_from_station
    ON bike_admin_actions (from_station_id);
CREATE INDEX idx_bike_admin_actions_to_station
    ON bike_admin_actions (to_station_id);
