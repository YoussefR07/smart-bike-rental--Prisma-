-- Test accounts for Postman, both with the password: password123
INSERT INTO users (email, password_hash, full_name, role, affiliation, verification_status, status, email_verified_at)
VALUES
  ('rider@test.com', '$2b$10$3r1F2t9EGzctif0prgDcmeaQTEBveTMh/CdSa0g91K6zmdU8yDqAS', 'Test Rider', 'rider', 'student', 'verified', 'active', NOW()),
  ('admin@test.com', '$2b$10$3r1F2t9EGzctif0prgDcmeaQTEBveTMh/CdSa0g91K6zmdU8yDqAS', 'Test Admin', 'admin', 'staff', 'verified', 'active', NOW());
