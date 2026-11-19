-- up migration
-- Marks special categories so a rename doesn't break them. Allowed values are
-- CATEGORY_KEYS in shared-types (only 'FUEL' for now).
ALTER TABLE categories ADD COLUMN IF NOT EXISTS category_key TEXT NULL;

-- Allowed fuel_type values are FUEL_TYPES in shared-types.
CREATE TABLE IF NOT EXISTS vehicles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    plate TEXT NULL,
    fuel_type TEXT NOT NULL,
    tank_capacity_l NUMERIC(5, 1) NULL,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One row per fuel transaction. trip_km is the distance driven from this fill
-- to the next one, so it's filled in at the next fill.
CREATE TABLE IF NOT EXISTS fuel_logs (
    transaction_id BIGINT PRIMARY KEY REFERENCES transactions(id) ON DELETE CASCADE,
    vehicle_id BIGINT NOT NULL REFERENCES vehicles(id),
    liters NUMERIC(6, 3) NOT NULL,
    is_full BOOLEAN NOT NULL,
    trip_km NUMERIC(7, 1) NULL
);


-- down migration
DROP TABLE IF EXISTS fuel_logs;
DROP TABLE IF EXISTS vehicles;
ALTER TABLE categories DROP COLUMN IF EXISTS category_key;
