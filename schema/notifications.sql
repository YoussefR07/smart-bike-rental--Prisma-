CREATE TABLE notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id         INT NOT NULL,
    type            VARCHAR(20),
    body            TEXT,
    sent_at         TIMESTAMP,
    read_at         TIMESTAMP
);