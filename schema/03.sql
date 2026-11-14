INSERT INTO bike_reports
    (bike_id, reporter_id, ride_id, report_type, category, description, photo_url, status, assigned_to, reviewed_by, created_at, resolved_at)
VALUES
    (1, 101, 5001, 'damage', 'brakes',    'Rear brake feels loose and barely stops the bike.',  'https://example.com/photos/br1.jpg', 'open',      NULL, NULL, '2026-11-01 08:15:00', NULL),
    (2, 102, 5002, 'issue',  'tire',      'Front tire is flat after the ride.',                 'https://example.com/photos/br2.jpg', 'in_review', 201,  NULL, '2026-11-02 09:30:00', NULL),
    (3, 103, NULL, 'theft',  'lock',      'Bike was missing from the dock when I arrived.',     NULL,                                 'in_review', 202,  NULL, '2026-11-03 18:45:00', NULL),
    (4, 104, 5004, 'damage', 'frame',     'Visible crack near the seat tube.',                  'https://example.com/photos/br4.jpg', 'resolved',  201,  203,  '2026-11-04 07:20:00', '2026-11-06 14:00:00'),
    (5, 105, 5005, 'issue',  'chain',     'Chain keeps slipping when pedaling uphill.',         NULL,                                 'closed',    202,  203,  '2026-11-05 12:10:00', '2026-11-07 10:30:00'),
    (1, 106, 5006, 'issue',  'seat',      'Seat will not stay at the right height.',            NULL,                                 'open',      NULL, NULL, '2026-11-08 16:00:00', NULL),
    (6, 107, 5007, 'other',  'battery',   'Display shows low battery right after unlocking.',   'https://example.com/photos/br7.jpg', 'open',      NULL, NULL, '2026-11-09 11:25:00', NULL),
    (7, 108, NULL, 'damage', 'handlebar', 'Handlebar is bent after someone knocked it over.',   'https://example.com/photos/br8.jpg', 'resolved',  203,  201,  '2026-11-10 08:50:00', '2026-11-11 13:15:00'),
    (8, 109, 5009, 'issue',  'lights',    'Front light does not turn on.',                      NULL,                                 'in_review', 201,  NULL, '2026-11-12 19:05:00', NULL),
    (2, 110, 5010, 'other',  'cleanliness','Seat is very dirty and wet.',                       NULL,                                 'closed',    202,  203,  '2026-11-13 09:40:00', '2026-11-14 08:00:00');