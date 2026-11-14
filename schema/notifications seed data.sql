INSERT INTO notifications (user_id, type, body, sent_at, read_at) VALUES
    (1, 'info',    'Welcome! Your account has been created.',          '2026-11-01 09:00:00', '2026-11-01 09:05:12'),
    (1, 'message', 'You have a new message from Sara.',                '2026-11-03 14:20:00', '2026-11-03 14:45:30'),
    (1, 'alert',   'A new device signed in to your account.',          '2026-11-10 22:15:00', NULL),
    (2, 'info',    'Your profile was updated successfully.',           '2026-11-02 11:30:00', '2026-11-02 12:00:00'),
    (2, 'warning', 'Your password will expire in 7 days.',             '2026-11-08 08:00:00', NULL),
    (2, 'message', 'Ahmed commented on your post.',                    '2026-11-12 16:40:00', '2026-11-12 17:10:45'),
    (3, 'alert',   'Payment failed. Please update your billing info.', '2026-11-09 07:50:00', '2026-11-09 08:30:00'),
    (3, 'info',    'Your weekly summary is ready.',                    '2026-11-13 06:00:00', NULL),
    (3, 'warning', 'Storage is almost full (90% used).',               '2026-11-13 18:25:00', NULL),
    (3, 'message', 'You were mentioned in a conversation.',            '2026-11-14 01:10:00', NULL);