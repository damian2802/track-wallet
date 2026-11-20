-- up migration
-- Places the user puts money away (ASNB, Moomoo, BSN...). Not called
-- "accounts" because better-auth already has an "account" table. Allowed
-- account_type values are SAVING_ACCOUNT_TYPES in shared-types.
CREATE TABLE IF NOT EXISTS saving_accounts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    account_type TEXT NOT NULL,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- A transaction in a SAVING category can be linked to an account, and can be
-- a withdrawal (money back out of the account) instead of a deposit.
ALTER TABLE transactions
    ADD COLUMN IF NOT EXISTS saving_account_id BIGINT NULL REFERENCES saving_accounts(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS is_withdrawal BOOLEAN NOT NULL DEFAULT FALSE;

-- What an account was worth on a day, typed in by the user.
CREATE TABLE IF NOT EXISTS account_valuations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES saving_accounts(id) ON DELETE CASCADE,
    valuation_date DATE NOT NULL,
    value NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- down migration
DROP TABLE IF EXISTS account_valuations;
ALTER TABLE transactions
    DROP COLUMN IF EXISTS is_withdrawal,
    DROP COLUMN IF EXISTS saving_account_id;
DROP TABLE IF EXISTS saving_accounts;
