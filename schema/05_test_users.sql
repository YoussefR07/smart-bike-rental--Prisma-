-- Test accounts for Postman, both with the password: password123
INSERT INTO users (email, password_hash, full_name, role, affiliation, verification_status, status, email_verified_at)
VALUES
  ('rider@test.com', '$2b$10$LNUoigGES9vTJKIo2pIqVuRc7NwukNUTHgqXXVszuQ0dqoo0cpz0m', 'Test Rider', 'rider', 'student', 'verified', 'active', NOW()),
  ('admin@test.com', '$2b$10$LNUoigGES9vTJKIo2pIqVuRc7NwukNUTHgqXXVszuQ0dqoo0cpz0m', 'Test Admin', 'admin', 'staff', 'verified', 'active', NOW());
