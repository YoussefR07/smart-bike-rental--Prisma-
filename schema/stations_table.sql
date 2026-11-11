-- stations: physical docking stations
-- stations has no outgoing foreign keys, so it can be created first.
-- Other tables reference it: bikes.current_station_id,
-- rides.start_station_id / end_station_id,
-- bike_admin_actions.from_station_id / to_station_id.
CREATE TABLE stations (
    station_id          SERIAL PRIMARY KEY,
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
