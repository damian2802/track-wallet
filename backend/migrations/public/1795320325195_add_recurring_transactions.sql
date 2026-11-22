-- up migration
-- Templates the backend turns into a transaction on each due day (salary,
-- subscriptions, debt payments...). Allowed frequency values are
-- RECURRING_FREQUENCIES in shared-types. day_of_month / month_of_year come from
-- start_date (month_of_year only for YEARLY). next_run_date is the next date a
-- transaction will be added on, NULL once the item has ended; last_run_date is
-- the last one added, so a rescheduled item never adds the same date twice.
-- category_id has no ON DELETE: deleting a category moves or deletes its
-- recurring items itself, like its transactions.
CREATE TABLE IF NOT EXISTS recurring_transactions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    category_id BIGINT NOT NULL REFERENCES categories(id),
    description TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    frequency TEXT NOT NULL,
    day_of_month INT NOT NULL,
    month_of_year INT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    next_run_date DATE NULL,
    last_run_date DATE NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    saving_account_id BIGINT NULL REFERENCES saving_accounts(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The recurring item a transaction was added from. Deleting the item keeps
-- the transactions it already added.
ALTER TABLE transactions
    ADD COLUMN IF NOT EXISTS recurring_id BIGINT NULL REFERENCES recurring_transactions(id) ON DELETE SET NULL;


-- down migration
ALTER TABLE transactions
    DROP COLUMN IF EXISTS recurring_id;
DROP TABLE IF EXISTS recurring_transactions;
