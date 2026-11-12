
INSERT INTO payments
(ride_id, payment_method_id, amount,
 status, attempt_no, gateway_reference)

VALUES

-- First ride: successful payment
(1, 1, 100.00, 'succeeded', 1, 'REF_001'),

-- Second ride: first attempt failed
(2, 1, 150.00, 'failed', 1, 'REF_002'),

-- Second ride: second attempt failed
(2, 1, 150.00, 'failed', 2, 'REF_003'),

-- Second ride: balance is now outstanding
(2, 1, 150.00, 'outstanding', 3, 'REF_004');
