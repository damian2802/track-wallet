-- up migration
-- A Car Maintenance transaction's car and, optionally, the odometer reading
-- (one row per transaction, like fuel_logs). The car is required on every
-- Car Maintenance transaction; the description says what was done.
CREATE TABLE IF NOT EXISTS maintenance_logs (
    transaction_id BIGINT PRIMARY KEY REFERENCES transactions(id) ON DELETE CASCADE,
    vehicle_id BIGINT NOT NULL REFERENCES vehicles(id),
    odometer_km NUMERIC(8, 1) NULL
);


-- down migration
DROP TABLE IF EXISTS maintenance_logs;
