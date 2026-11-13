-- payment_methods: saved payment methods (cards, wallets) owned by a user
CREATE TABLE payment_methods (
    payment_method_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL,
    method_type VARCHAR(12) NOT NULL,
    gateway_token VARCHAR(255) NOT NULL UNIQUE,
    brand VARCHAR(30),
    last4 CHAR(4),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- ON DELETE RESTRICT: a user with saved payment methods can't be deleted,
    -- so payment history stays linked to a valid card record
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT
);