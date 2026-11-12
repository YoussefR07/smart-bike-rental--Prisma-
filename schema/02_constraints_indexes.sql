-- ============================================================
-- 02_constraints_indexes.sql  |  Smart Bike Rental  |  Milestone 2
-- Run AFTER 01_create_tables.sql. Indexes only; column-level
-- constraints live in 01. One section per table, same order as 01.
-- Note: PRIMARY KEY and UNIQUE already create indexes, so do not
-- re-index those columns (e.g. payments(ride_id) is already the
-- leading column of uq_payments_ride_attempt).
-- ============================================================

-- payments
CREATE INDEX idx_payments_method
    ON payments(payment_method_id);

CREATE INDEX idx_payments_outstanding
    ON payments(status)
    WHERE status = 'outstanding';

CREATE INDEX idx_payments_created_at
    ON payments(created_at);

-- TODO: one section per remaining table (FK columns, status columns,
--       columns used in WHERE / JOIN / ORDER BY)
