DROP TABLE IF EXISTS bike_reports;

CREATE TABLE bike_reports (
    bike_report_id SERIAL PRIMARY KEY,
    bike_id        INT,
    reporter_id    INT,
    ride_id        INT,
    report_type    VARCHAR(12),
    category       VARCHAR(20),
    description    TEXT,
    photo_url      VARCHAR(500),
    status         VARCHAR(12),
    assigned_to    INT,
    reviewed_by    INT,
    created_at     TIMESTAMP,
    resolved_at    TIMESTAMP
);