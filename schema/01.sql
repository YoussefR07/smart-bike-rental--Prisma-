 
CREATE TABLE payments (

    payment_id SERIAL PRIMARY KEY,

    ride_id INT NOT NULL
        REFERENCES rides(ride_id),

    payment_method_id INT NOT NULL
        REFERENCES payment_methods(payment_method_id),

    amount NUMERIC(8,2) NOT NULL
        CHECK (amount > 0),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'succeeded',
            'failed',
            'outstanding',
            'settled'
        )),

    attempt_no INT NOT NULL DEFAULT 1
        CHECK (attempt_no > 0),

    gateway_reference VARCHAR(100) UNIQUE,

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT unique_ride_attempt
        UNIQUE (ride_id, attempt_no)
);