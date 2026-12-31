-- Reservations, subscriptions and ride ratings. Safe to run more than once.
-- Run AFTER 01-07.
BEGIN;

CREATE TABLE IF NOT EXISTS reservations (
    reservation_id SERIAL      PRIMARY KEY,
    user_id        INT         NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    bike_id        INT         NOT NULL REFERENCES bikes(bike_id) ON DELETE CASCADE,
    status         VARCHAR(10) NOT NULL DEFAULT 'active'
                   CHECK (status IN ('active', 'used', 'cancelled', 'expired')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at     TIMESTAMPTZ NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_reservations_active_user
    ON reservations(user_id) WHERE status = 'active';
CREATE UNIQUE INDEX IF NOT EXISTS uq_reservations_active_bike
    ON reservations(bike_id) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS subscriptions (
    subscription_id   SERIAL       PRIMARY KEY,
    user_id           INT          NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    pricing_plan_id   INT          NOT NULL REFERENCES pricing_plans(pricing_plan_id) ON DELETE RESTRICT,
    payment_method_id INT          NOT NULL REFERENCES payment_methods(payment_method_id) ON DELETE RESTRICT,
    price_paid        NUMERIC(8,2) NOT NULL CHECK (price_paid >= 0),
    starts_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    ends_at           TIMESTAMPTZ  NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id, ends_at DESC);

ALTER TABLE rides ADD COLUMN IF NOT EXISTS subscription_id INT
    REFERENCES subscriptions(subscription_id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS ride_ratings (
    ride_id    INT          PRIMARY KEY REFERENCES rides(ride_id) ON DELETE CASCADE,
    stars      SMALLINT     NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment    VARCHAR(500),
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- One daily / weekly / monthly plan per rider category.
-- Only missing plans are added, so prices already set are kept.
INSERT INTO pricing_plans
    (name, duration_type, rider_category, price, discount_percent, created_by)
SELECT v.name, v.duration, v.category, v.price, v.discount, a.user_id
  FROM (VALUES
        ('Daily pass',           'daily',   'other',    60.00,  0),
        ('Weekly pass',          'weekly',  'other',   200.00,  0),
        ('Monthly pass',         'monthly', 'other',   600.00,  0),
        ('Staff daily pass',     'daily',   'staff',    60.00,  0),
        ('Staff weekly pass',    'weekly',  'staff',   200.00,  0),
        ('Staff monthly pass',   'monthly', 'staff',   600.00,  0),
        ('Student daily pass',   'daily',   'student',  60.00, 30),
        ('Student weekly pass',  'weekly',  'student', 200.00, 30),
        ('Student monthly pass', 'monthly', 'student', 600.00, 30)
       ) AS v(name, duration, category, price, discount)
 CROSS JOIN (SELECT user_id FROM users WHERE role IN ('admin', 'company')
              ORDER BY user_id LIMIT 1) AS a
 WHERE NOT EXISTS (SELECT 1 FROM pricing_plans p
                    WHERE p.duration_type = v.duration
                      AND p.rider_category = v.category AND p.is_active);

COMMIT;
