-- Per-kilometre pricing set by admins, and the cost of each ride.
-- Safe to run more than once.
CREATE TABLE IF NOT EXISTS pricing_settings (
    id           INT          PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    base_fare    NUMERIC(8,2) NOT NULL CHECK (base_fare >= 0),
    price_per_km NUMERIC(8,2) NOT NULL CHECK (price_per_km >= 0),
    updated_at   TIMESTAMP    NOT NULL DEFAULT NOW()
);
INSERT INTO pricing_settings (id, base_fare, price_per_km) VALUES (1, 5, 3)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE rides ADD COLUMN IF NOT EXISTS total_cost NUMERIC(8,2);
