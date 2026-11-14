-- sent_at defaults to the current time, and body can't be empty
ALTER TABLE notifications
    ALTER COLUMN sent_at SET DEFAULT CURRENT_TIMESTAMP,
    ALTER COLUMN sent_at SET NOT NULL,
    ALTER COLUMN type SET NOT NULL,
    ALTER COLUMN body SET NOT NULL;

-- type must be one of a fixed set of values
ALTER TABLE notifications
    ADD CONSTRAINT chk_notifications_type
    CHECK (type IN ('info', 'warning', 'alert', 'message'));

-- a notification can't be read before it was sent
ALTER TABLE notifications
    ADD CONSTRAINT chk_notifications_read_after_sent
    CHECK (read_at IS NULL OR read_at >= sent_at);

-- body can't be just blank spaces
ALTER TABLE notifications
    ADD CONSTRAINT chk_notifications_body_not_blank
    CHECK (length(trim(body)) > 0);