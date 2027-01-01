-- DEVELOPMENT ONLY: permanently removes all ten application tables and data.
-- Select smart_bike_rental in pgAdmin before running this entire file.
-- Stop the API first. Do not run against a database whose data must be kept.
-- Then run 01_create_tables.sql, 02_constraints_indexes.sql,
-- 03_seed_data.sql, 04_m3_alterations.sql, and 05 to 08, once each in that order.
-- This file also works in psql; it contains no psql-only commands.

BEGIN;

DO $$
BEGIN
    IF current_database() <> 'smart_bike_rental' THEN
        RAISE EXCEPTION 'Reset refused: select the smart_bike_rental development database';
    END IF;
END
$$;

-- Reverse dependency order. No CASCADE: unexpected external dependencies
-- cause an error and roll back the whole reset instead of being deleted.
DROP TABLE IF EXISTS public.ride_ratings;
DROP TABLE IF EXISTS public.reservations;
DROP TABLE IF EXISTS public.favorite_stations;
DROP TABLE IF EXISTS public.pricing_settings;
DROP TABLE IF EXISTS public.payments;
DROP TABLE IF EXISTS public.bike_reports;
DROP TABLE IF EXISTS public.bike_admin_actions;
DROP TABLE IF EXISTS public.rides;
DROP TABLE IF EXISTS public.subscriptions;
DROP TABLE IF EXISTS public.notifications;
DROP TABLE IF EXISTS public.bikes;
DROP TABLE IF EXISTS public.pricing_plans;
DROP TABLE IF EXISTS public.payment_methods;
DROP TABLE IF EXISTS public.stations;
DROP TABLE IF EXISTS public.users;

COMMIT;
