-- Demonstration data for your bike_admin_actions contribution.
-- Run ONCE in a development database, after users, stations, bikes and
-- bike_admin_actions exist. Creates its own clearly labelled sample records.
-- The example action names are illustrative, not approved backlog values.
-- This records example history only; it does not move bikes or change status.
-- Merge the sample data into the team's 03_seed_data.sql during integration.

BEGIN;

WITH sample_admin AS (
    INSERT INTO users (email, password_hash, full_name, role, status)
    VALUES ('bike-actions-demo@example.invalid', 'DEMO_ONLY_NOT_A_LOGIN_HASH',
            'Bike Actions Demo Admin', 'admin', 'active')
    RETURNING user_id
), source_station AS (
    INSERT INTO stations
        (name, latitude, longitude, dock_capacity, max_bikes_threshold)
    VALUES ('Bike Actions Demo Source', 30.000000, 31.000000, 10, 10)
    RETURNING station_id
), destination_station AS (
    INSERT INTO stations
        (name, latitude, longitude, dock_capacity, max_bikes_threshold)
    VALUES ('Bike Actions Demo Destination', 30.001000, 31.001000, 10, 10)
    RETURNING station_id
), sample_bike AS (
    INSERT INTO bikes (bike_code, qr_code, current_station_id)
    SELECT 'BAA1', 'bike-admin-actions-demo-qr', station_id
    FROM destination_station
    RETURNING bike_id
)
INSERT INTO bike_admin_actions
    (bike_id, admin_id, action, from_station_id, to_station_id, performed_at)
SELECT b.bike_id, a.user_id, example.action,
       CASE WHEN example.action = 'transfer' THEN s.station_id END,
       CASE WHEN example.action = 'transfer' THEN d.station_id END,
       NOW() - example.age
FROM sample_admin a
CROSS JOIN source_station s
CROSS JOIN destination_station d
CROSS JOIN sample_bike b
CROSS JOIN (VALUES
    ('disable', INTERVAL '3 hours'),
    ('transfer', INTERVAL '2 hours'),
    ('enable', INTERVAL '1 hour')
) AS example(action, age);

COMMIT;

-- Show the three sample actions together with their related records.
SELECT a.bike_admin_action_id, b.bike_code, u.full_name AS admin_name,
       a.action, source.name AS from_station, destination.name AS to_station,
       a.performed_at
FROM bike_admin_actions a
JOIN bikes b ON b.bike_id = a.bike_id
JOIN users u ON u.user_id = a.admin_id
LEFT JOIN stations source ON source.station_id = a.from_station_id
LEFT JOIN stations destination ON destination.station_id = a.to_station_id
WHERE u.email = 'bike-actions-demo@example.invalid'
ORDER BY a.performed_at, a.bike_admin_action_id;
