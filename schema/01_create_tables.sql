CREATE TABLE users (
    user_id             SERIAL       PRIMARY KEY,
    email               VARCHAR(255) NOT NULL UNIQUE,
    password_hash       VARCHAR(255) NOT NULL,
    full_name           VARCHAR(100) NOT NULL,
    role                VARCHAR(10)  NOT NULL DEFAULT 'rider'
                        CHECK (role IN ('rider', 'admin', 'company')),
    affiliation         VARCHAR(10)  NOT NULL DEFAULT 'other'
                        CHECK (affiliation IN ('student', 'staff', 'other')),
    verification_status VARCHAR(10)  NOT NULL DEFAULT 'pending'
                        CHECK (verification_status IN ('pending', 'verified', 'failed')),
    status              VARCHAR(10)  NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'active', 'suspended')),
    email_verified_at   TIMESTAMP,
    token_hash          VARCHAR(255),
    token_purpose       VARCHAR(20)
                        CHECK (token_purpose IN ('email_verification', 'password_reset')),
    token_expires_at    TIMESTAMP,
    created_at          TIMESTAMP    NOT NULL DEFAULT NOW()
);