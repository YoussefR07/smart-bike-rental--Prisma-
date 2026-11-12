


CREATE INDEX idx_payments_ride
ON payments(ride_id);


CREATE INDEX idx_payments_method
ON payments(payment_method_id);


CREATE INDEX idx_payments_outstanding
ON payments(status)
WHERE status = 'outstanding';


CREATE INDEX idx_payments_created_at
ON payments(created_at);
