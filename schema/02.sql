ALTER TABLE bike_reports
    ALTER COLUMN bike_id     SET NOT NULL,
    ALTER COLUMN reporter_id SET NOT NULL,
    ALTER COLUMN report_type SET NOT NULL,
    ALTER COLUMN status      SET NOT NULL,
    ALTER COLUMN created_at  SET NOT NULL,
    ALTER COLUMN status      SET DEFAULT 'open',
    ALTER COLUMN created_at  SET DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE bike_reports
    ADD CONSTRAINT chk_bike_reports_type
        CHECK (report_type IN ('damage', 'issue', 'theft', 'other')),
    ADD CONSTRAINT chk_bike_reports_status
        CHECK (status IN ('open', 'in_review', 'resolved', 'closed')),
    ADD CONSTRAINT chk_bike_reports_resolved_after_created
        CHECK (resolved_at IS NULL OR resolved_at >= created_at),
    ADD CONSTRAINT chk_bike_reports_resolved_status
        CHECK (resolved_at IS NULL OR status IN ('resolved', 'closed'));