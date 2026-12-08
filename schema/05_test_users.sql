-- Test accounts for Postman, both with the password: password123
INSERT INTO users (email, password_hash, full_name, role, affiliation, verification_status, status, email_verified_at)
VALUES
  ('rider@test.com', 'PASTE_HASH_HERE', 'Test Rider', 'rider', 'student', 'verified', 'active', NOW()),
  ('admin@test.com', 'PASTE_HASH_HERE', 'Test Admin', 'admin', 'staff', 'verified', 'active', NOW());