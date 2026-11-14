-- ============================================================
-- 03_seed_data.sql  |  Smart Bike Rental  |  Milestone 2
-- Run AFTER 01_create_tables.sql and 02_constraints_indexes.sql
-- on an empty database. Rows are inserted in dependency order.
-- Explicit IDs are used so foreign keys are easy to read; the
-- sequences are re-synced at the end of the script.
-- Placeholder hashes/tokens only: no real credentials or card data.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- users (1 admin, 1 company, 5 riders in different states)
-- ------------------------------------------------------------
INSERT INTO users
    (user_id, email, password_hash, full_name, role, affiliation,
     verification_status, status, email_verified_at, token_hash,
     token_purpose, token_expires_at, created_at)
VALUES
 (1, 'admin@giu-uni.de',            'hash_admin_01',   'Nour Admin',    'admin',   'staff',   'verified', 'active',    '2026-09-01 09:00', NULL, NULL, NULL, '2026-09-01 08:55'),
 (2, 'company@giu-uni.de',          'hash_company_01', 'Karim Company', 'company', 'staff',   'verified', 'active',    '2026-09-01 09:10', NULL, NULL, NULL, '2026-09-01 09:05'),
 (3, 'ahmed.hassan@giu-uni.de',     'hash_rider_03',   'Ahmed Hassan',  'rider',   'student', 'verified', 'active',    '2026-09-10 10:00', NULL, NULL, NULL, '2026-09-10 09:50'),
 (4, 'mona.samir@giu-uni.de',       'hash_rider_04',   'Mona Samir',    'rider',   'student', 'verified', 'active',    '2026-09-11 11:00', NULL, NULL, NULL, '2026-09-11 10:45'),
 (5, 'omar.khaled@giu-uni.de',      'hash_rider_05',   'Omar Khaled',   'rider',   'staff',   'verified', 'active',    '2026-09-12 12:00', NULL, NULL, NULL, '2026-09-12 11:40'),
 -- registered but has not confirmed the e-mail link yet (US-001)
 (6, 'sara.nabil@giu-uni.de',       'hash_rider_06',   'Sara Nabil',    'rider',   'student', 'pending',  'pending',   NULL, 'verify_token_hash_06', 'email_verification', '2026-11-16 12:00', '2026-11-14 12:00'),
 -- suspended by an admin (US-004)
 (7, 'youssef.adel@giu-uni.de',     'hash_rider_07',   'Youssef Adel',  'rider',   'other',   'failed',   'suspended', '2026-09-15 14:00', NULL, NULL, NULL, '2026-09-15 13:50');

-- ------------------------------------------------------------
-- stations
-- ------------------------------------------------------------
INSERT INTO stations
    (station_id, name, latitude, longitude, dock_capacity,
     min_bikes_threshold, max_bikes_threshold, is_active, created_at)
VALUES
 (1, 'Monorail Station',        30.007000, 31.491000, 12, 2, 10, TRUE,  '2026-09-01 09:30'),
 (2, 'Faculty of Engineering',  30.008200, 31.492500, 10, 1,  8, TRUE,  '2026-09-01 09:30'),
 (3, 'Admin Building',          30.006500, 31.493800,  8, 1,  6, TRUE,  '2026-09-01 09:30'),
 (4, 'Sports Hall',             30.009100, 31.490200,  8, 0,  8, FALSE, '2026-09-02 10:00');

-- ------------------------------------------------------------
-- payment_methods (tokens only, never raw card numbers: US-005)
-- ------------------------------------------------------------
INSERT INTO payment_methods
    (payment_method_id, user_id, method_type, gateway_token, brand, last4, is_default, created_at)
VALUES
 (1, 3, 'card',   'tok_demo_0001', 'Visa',       '4242', TRUE,  '2026-09-10 10:30'),
 (2, 3, 'card',   'tok_demo_0002', 'Mastercard', '1881', FALSE, '2026-09-20 18:00'),
 (3, 4, 'wallet', 'tok_demo_0003', NULL,         NULL,   TRUE,  '2026-09-11 11:30'),
 (4, 5, 'card',   'tok_demo_0004', 'Mastercard', '5100', TRUE,  '2026-09-12 12:30');

-- ------------------------------------------------------------
-- pricing_plans (configured by the company user: US-006)
-- ------------------------------------------------------------
INSERT INTO pricing_plans
    (pricing_plan_id, name, duration_type, rider_category, price,
     discount_percent, discount_valid_until, is_active, created_by, created_at)
VALUES
 (1, 'Student per ride',  'per_ride', 'student', 10.00,  0, NULL,         TRUE,  2, '2026-09-02 09:00'),
 (2, 'Standard per ride', 'per_ride', 'other',   15.00,  0, NULL,         TRUE,  2, '2026-09-02 09:00'),
 (3, 'Standard daily',    'daily',    'other',   60.00, 10, '2026-12-31', TRUE,  2, '2026-09-02 09:05'),
 (4, 'Student weekly',    'weekly',   'student', 150.00, 0, NULL,         TRUE,  2, '2026-09-02 09:05'),
 (5, 'Standard monthly (old)', 'monthly', 'other', 220.00, 0, NULL,       FALSE, 2, '2026-09-02 09:10');

-- ------------------------------------------------------------
-- bikes (current_station_id is NULL while out on a ride / retired)
-- ------------------------------------------------------------
INSERT INTO bikes
    (bike_id, bike_code, qr_code, status, current_station_id, created_at)
VALUES
 (1, 'B001', 'QR-GIU-B001', 'available',   1,    '2026-09-03 09:00'),
 (2, 'B002', 'QR-GIU-B002', 'available',   1,    '2026-09-03 09:00'),
 (3, 'B003', 'QR-GIU-B003', 'available',   2,    '2026-09-03 09:00'),
 (4, 'B004', 'QR-GIU-B004', 'in_use',      NULL, '2026-09-03 09:00'),
 (5, 'B005', 'QR-GIU-B005', 'maintenance', 3,    '2026-09-03 09:00'),
 (6, 'B006', 'QR-GIU-B006', 'available',   3,    '2026-09-03 09:00'),
 (7, 'B007', 'QR-GIU-B007', 'retired',     NULL, '2026-09-03 09:00'),
 (8, 'B008', 'QR-GIU-B008', 'available',   2,    '2026-09-03 09:00');

-- ------------------------------------------------------------
-- notifications
-- ------------------------------------------------------------
INSERT INTO notifications
    (notification_id, user_id, type, body, sent_at, read_at)
VALUES
 (1, 3, 'info',    'Your ride has started.',                                   '2026-11-14 08:00', '2026-11-14 08:01'),
 (2, 3, 'info',    'Your ride has ended. Receipt: 10.00 EGP.',                 '2026-11-10 08:55', '2026-11-10 09:10'),
 (3, 5, 'alert',   'Payment failed. An outstanding balance was recorded.',     '2026-11-11 17:35', NULL),
 (4, 5, 'warning', 'Your balance is outstanding. Settle it to unlock bikes.',  '2026-11-12 09:00', NULL),
 (5, 4, 'message', 'The bike you reported is under repair. Thank you!',        '2026-11-12 15:00', '2026-11-12 16:20'),
 (6, 7, 'alert',   'Your account has been suspended.',                         '2026-10-01 10:00', '2026-10-01 10:30');

-- ------------------------------------------------------------
-- rides (price snapshot kept in unit_price_applied: US-006)
-- one active ride per rider and per bike (partial unique indexes)
-- ------------------------------------------------------------
INSERT INTO rides
    (ride_id, user_id, bike_id, pricing_plan_id, unit_price_applied,
     start_station_id, end_station_id, start_time, end_time,
     distance_m, status, unlock_method)
VALUES
 (1, 3, 1, 1, 10.00, 1, 2,    '2026-11-10 08:30', '2026-11-10 08:55', 2400, 'completed', 'qr'),
 (2, 4, 3, 1, 10.00, 2, 1,    '2026-11-10 13:00', '2026-11-10 13:20', 2300, 'completed', 'qr'),
 (3, 5, 6, 2, 15.00, 3, 1,    '2026-11-11 17:00', '2026-11-11 17:30', 3100, 'completed', 'bike_code'),
 -- ride still in progress: no end station / end time yet
 (4, 3, 4, 1, 10.00, 1, NULL, '2026-11-14 08:00', NULL,                NULL, 'active',    'qr'),
 -- bike failed mid-ride, ride ended without a dock (US-023)
 (5, 4, 5, 1, 10.00, 3, NULL, '2026-11-12 14:00', '2026-11-12 14:10',  300, 'cancelled', 'qr'),
 (6, 5, 2, 2, 15.00, 1, 2,    '2026-11-08 09:00', '2026-11-08 09:40', 3800, 'completed', 'qr');

-- ------------------------------------------------------------
-- payments (one row per attempt; failed -> outstanding: US-008)
-- ------------------------------------------------------------
INSERT INTO payments
    (payment_id, ride_id, payment_method_id, amount, status,
     attempt_no, gateway_reference, created_at)
VALUES
 (1, 1, 1, 10.00, 'succeeded',   1, 'ch_demo_0001', '2026-11-10 08:55'),
 (2, 2, 3, 10.00, 'succeeded',   1, 'ch_demo_0002', '2026-11-10 13:20'),
 (3, 3, 4, 15.00, 'failed',      1, 'ch_demo_0003', '2026-11-11 17:30'),
 (4, 3, 4, 15.00, 'outstanding', 2, 'ch_demo_0004', '2026-11-11 17:35'),
 (5, 6, 4, 15.00, 'succeeded',   1, 'ch_demo_0005', '2026-11-08 09:40');

-- ------------------------------------------------------------
-- bike_reports (US-021, US-022, US-024)
-- ------------------------------------------------------------
INSERT INTO bike_reports
    (bike_report_id, bike_id, reporter_id, ride_id, report_type, category,
     description, photo_url, status, assigned_to, reviewed_by,
     created_at, resolved_at)
VALUES
 (1, 5, 4, 5,    'malfunction', 'other', 'Lock would not release at the dock.',        'https://example.com/photos/r1.jpg', 'in_progress', 1, 1, '2026-11-12 14:10', NULL),
 (2, 7, 3, NULL, 'damage', 'tires',  'Rear tire is flat.',                         NULL,                                'resolved',     1, 1, '2026-10-20 09:00', '2026-10-22 15:00'),
 (3, 2, 5, 6,    'malfunction', 'brakes', 'Brakes felt weak.',                          NULL,                                'rejected',     1, 1, '2026-11-08 09:45', '2026-11-09 10:00'),
 -- new safety report, not yet reviewed or assigned
 (4, 4, 3, 4,    'other', 'other',  'Near-miss with a car at the campus gate.',   NULL,                                'open',         NULL, NULL, '2026-11-14 08:20', NULL);

-- ------------------------------------------------------------
-- bike_admin_actions (audit log: who, when, which bike: US-027)
-- ------------------------------------------------------------
INSERT INTO bike_admin_actions
    (bike_admin_action_id, bike_id, admin_id, action,
     from_station_id, to_station_id, performed_at)
VALUES
 (1, 5, 1, 'maintain',  NULL, NULL, '2026-11-12 14:30'),
 (2, 5, 1, 'maintain',  NULL, NULL, '2026-11-13 10:00'),
 (3, 3, 1, 'relocate',  1,    2,    '2026-11-09 08:00'),
 (4, 7, 1, 'retire',    NULL, NULL, '2026-10-23 09:00'),
 (5, 2, 1, 'restore',   NULL, NULL, '2026-11-09 10:05');

COMMIT;

-- ------------------------------------------------------------
-- Re-sync every SERIAL sequence with the explicit IDs above
-- ------------------------------------------------------------
SELECT setval(pg_get_serial_sequence('users',              'user_id'),              (SELECT MAX(user_id)              FROM users));
SELECT setval(pg_get_serial_sequence('stations',           'station_id'),           (SELECT MAX(station_id)           FROM stations));
SELECT setval(pg_get_serial_sequence('payment_methods',    'payment_method_id'),    (SELECT MAX(payment_method_id)    FROM payment_methods));
SELECT setval(pg_get_serial_sequence('pricing_plans',      'pricing_plan_id'),      (SELECT MAX(pricing_plan_id)      FROM pricing_plans));
SELECT setval(pg_get_serial_sequence('bikes',              'bike_id'),              (SELECT MAX(bike_id)              FROM bikes));
SELECT setval(pg_get_serial_sequence('notifications',      'notification_id'),      (SELECT MAX(notification_id)      FROM notifications));
SELECT setval(pg_get_serial_sequence('rides',              'ride_id'),              (SELECT MAX(ride_id)              FROM rides));
SELECT setval(pg_get_serial_sequence('payments',           'payment_id'),           (SELECT MAX(payment_id)           FROM payments));
SELECT setval(pg_get_serial_sequence('bike_reports',       'bike_report_id'),       (SELECT MAX(bike_report_id)       FROM bike_reports));
SELECT setval(pg_get_serial_sequence('bike_admin_actions', 'bike_admin_action_id'), (SELECT MAX(bike_admin_action_id) FROM bike_admin_actions));


-- ============================================================
-- TRY TO BREAK THE SCHEMA (milestone step 8.4)
-- Run each statement ONE AT A TIME. Every one must be REJECTED.
-- They are commented out so the script above still runs cleanly.
-- ============================================================
-- 1. Duplicate email (UNIQUE):
-- INSERT INTO users (email, password_hash, full_name) VALUES ('admin@giu-uni.de', 'x', 'Dup');
-- 2. Invalid status (CHECK):
-- INSERT INTO users (email, password_hash, full_name, status) VALUES ('a@giu-uni.de', 'x', 'A', 'banned');
-- 3. Missing foreign key (FK): user 999 does not exist:
-- INSERT INTO payment_methods (user_id, method_type, gateway_token) VALUES (999, 'card', 'tok_x');
-- 4. Second active ride for the same rider (partial unique index):
-- INSERT INTO rides (user_id, bike_id, pricing_plan_id, unit_price_applied, start_station_id, unlock_method) VALUES (3, 8, 1, 10.00, 2, 'qr');
-- 5. Completed ride without an end time (CHECK chk_completed_has_end):
-- INSERT INTO rides (user_id, bike_id, pricing_plan_id, unit_price_applied, start_station_id, status, unlock_method) VALUES (4, 8, 1, 10.00, 2, 'completed', 'qr');
-- 6. Negative price (CHECK):
-- INSERT INTO pricing_plans (name, duration_type, rider_category, price, created_by) VALUES ('Free', 'per_ride', 'student', -5, 2);
-- 7. Station threshold above capacity (CHECK chk_station_thresholds):
-- INSERT INTO stations (name, latitude, longitude, dock_capacity, max_bikes_threshold) VALUES ('Bad', 30.0, 31.0, 5, 9);
-- 8. Deleting a user who has rides (ON DELETE RESTRICT):
-- DELETE FROM users WHERE user_id = 3;
-- 9. Same payment attempt twice (UNIQUE ride_id + attempt_no):
-- INSERT INTO payments (ride_id, payment_method_id, amount, attempt_no) VALUES (1, 1, 10.00, 1);
-- 10. Notification read before it was sent (CHECK):
-- INSERT INTO notifications (user_id, type, body, sent_at, read_at) VALUES (3, 'info', 'x', '2026-11-14 10:00', '2026-11-14 09:00');
