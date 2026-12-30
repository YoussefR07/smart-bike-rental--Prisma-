-- Favorite stations per rider. Safe to run more than once.
CREATE TABLE IF NOT EXISTS favorite_stations (
    user_id     INT       NOT NULL REFERENCES users(user_id)       ON DELETE CASCADE,
    station_id  INT       NOT NULL REFERENCES stations(station_id) ON DELETE CASCADE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, station_id)
);
