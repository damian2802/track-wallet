-- up migration
CREATE TABLE IF NOT EXISTS categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_name TEXT NOT NULL,
  category_type TEXT NOT NULL CHECK (category_type IN ('INCOME', 'EXPENSE')),
  default_value BOOLEAN DEFAULT TRUE,
  user_id TEXT,

  CONSTRAINT fk_catergories_user
    FOREIGN KEY (user_id)
    REFERENCES "user"(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transactions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id BIGINT,
  description TEXT,
  amount NUMERIC (12, 2) NOT NULL,
  transaction_date TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ,
  user_id TEXT,

  CONSTRAINT fk_transactions_user
    FOREIGN KEY (user_id)
    REFERENCES "user"(id)
    ON DELETE CASCADE,

  CONSTRAINT fk_transactions_category
    FOREIGN KEY (category_id) 
    REFERENCES categories(id)
);

-- down migration
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS categories;

