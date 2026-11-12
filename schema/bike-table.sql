-- 01_create_tables.sql  (bikes entity)
-- NOTE: the stations table must be created BEFORE this one,
-- because bikes.current_station_id references it.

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

-- current_station_id is NULL while a bike is out on a ride (not docked).
-- Indexes to speed up the "bikes at a station" lookups (US-010, US-011):
CREATE INDEX idx_bikes_current_station ON bikes(current_station_id);
CREATE INDEX idx_bikes_status          ON bikes(status);


INSERT INTO bikes (bike_code, qr_code, status, current_station_id) VALUES
('B001', 'QR-B001-A1F3', 'available',   1),
('B002', 'QR-B002-C7D9', 'available',   1),
('B003', 'QR-B003-E4K2', 'in_use',      NULL),
('B004', 'QR-B004-H8M5', 'maintenance', 2);



INSERT INTO bikes (bike_code, qr_code, status) VALUES ('B001', 'QR-X', 'available');  -- duplicate bike_code
INSERT INTO bikes (bike_code, qr_code, status) VALUES ('B005', 'QR-Y', 'flying');     -- invalid status
INSERT INTO bikes (bike_code, qr_code, current_station_id) VALUES ('B006', 'QR-Z', 999); -- missing station
