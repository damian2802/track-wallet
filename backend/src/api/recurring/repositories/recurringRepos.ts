// backend\src\api\recurring\repositories\recurringRepos.ts
import { getPool } from "../../../db/connection.js";
import { RecurringFrequency, RecurringTransaction } from "@project/shared-types/recurring";

type Param = string | number | boolean | null;

// Everything the service has worked out for a create/update. start_date is the
// 1st of the start month, end_date the last day of the end month.
export interface RecurringWrite {
  category_id: number;
  description: string;
  amount: number;
  frequency: RecurringFrequency;
  day_of_month: number;
  month_of_year: number | null;
  start_date: string;
  end_date: string | null;
  next_run_date: string | null;
  active: boolean;
  saving_account_id: number | null;
}

// A due item, as the scheduler needs it.
export interface DueRecurringRow {
  id: string;
  user_id: string;
  frequency: RecurringFrequency;
  day_of_month: number;
  month_of_year: number | null;
  start_date: string;
  end_date: string | null;
  next_run_date: string;
}

// Small by nature (a user's own recurring items), so not paginated.
// Active first by the next one due, then not active ones; ended items (no next date) last.
export const getRecurring = async (user_id: string): Promise<RecurringTransaction[]> => {
  const result = await getPool().query(`
    SELECT
      r.id,
      r.category_id,
      c.category_name,
      c.category_type,
      r.description,
      r.amount,
      r.frequency,
      r.day_of_month,
      r.month_of_year,
      to_char(r.start_date, 'YYYY-MM') AS start_month,
      to_char(r.end_date, 'YYYY-MM') AS end_month,
      to_char(r.next_run_date, 'YYYY-MM-DD') AS next_run_date,
      to_char(r.last_run_date, 'YYYY-MM-DD') AS last_run_date,
      r.active,
      r.saving_account_id,
      sa.name AS saving_account_name
    FROM recurring_transactions r
    JOIN categories c ON c.id = r.category_id
    LEFT JOIN saving_accounts sa ON sa.id = r.saving_account_id
    WHERE r.user_id = $1
    ORDER BY (r.next_run_date IS NULL), r.active DESC, r.next_run_date ASC, r.id ASC`,
  [user_id]);

  return result.rows;
};

export const getRecurringById = async (user_id: string, id: number): Promise<RecurringTransaction | undefined> => {
  const result = await getPool().query(`
    SELECT
      r.id,
      r.category_id,
      c.category_name,
      c.category_type,
      r.description,
      r.amount,
      r.frequency,
      r.day_of_month,
      r.month_of_year,
      to_char(r.start_date, 'YYYY-MM') AS start_month,
      to_char(r.end_date, 'YYYY-MM') AS end_month,
      to_char(r.next_run_date, 'YYYY-MM-DD') AS next_run_date,
      to_char(r.last_run_date, 'YYYY-MM-DD') AS last_run_date,
      r.active,
      r.saving_account_id,
      sa.name AS saving_account_name
    FROM recurring_transactions r
    JOIN categories c ON c.id = r.category_id
    LEFT JOIN saving_accounts sa ON sa.id = r.saving_account_id
    WHERE r.user_id = $1
      AND r.id = $2`,
  [user_id, id]);

  return result.rows[0];
};

export const addRecurring = async (user_id: string, w: RecurringWrite): Promise<{ id: string }> => {
  const result = await getPool().query(`
    INSERT INTO recurring_transactions
      (user_id, category_id, description, amount, frequency, day_of_month, month_of_year,
       start_date, end_date, next_run_date, active, saving_account_id)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING id`,
  [
    user_id,
    w.category_id,
    w.description,
    w.amount,
    w.frequency,
    w.day_of_month,
    w.month_of_year,
    w.start_date,
    w.end_date,
    w.next_run_date,
    w.active,
    w.saving_account_id,
  ]);

  return result.rows[0];
};

export const updateRecurring = async (
  user_id: string,
  id: number,
  w: RecurringWrite
): Promise<{ id: string } | undefined> => {
  const params: Param[] = [
    w.category_id,
    w.description,
    w.amount,
    w.frequency,
    w.day_of_month,
    w.month_of_year,
    w.start_date,
    w.end_date,
    w.next_run_date,
    w.active,
    w.saving_account_id,
    id,
    user_id,
  ];

  const result = await getPool().query(`
    UPDATE recurring_transactions
      SET category_id = $1,
          description = $2,
          amount = $3,
          frequency = $4,
          day_of_month = $5,
          month_of_year = $6,
          start_date = $7,
          end_date = $8,
          next_run_date = $9,
          active = $10,
          saving_account_id = $11,
          updated_at = NOW()
      WHERE id = $12 AND user_id = $13
    RETURNING id`,
  params);

  return result.rows[0];
};

export const deleteRecurring = async (user_id: string, id: number): Promise<{ id: string } | undefined> => {
  const result = await getPool().query(`
    DELETE FROM recurring_transactions
      WHERE id = $1 AND user_id = $2
    RETURNING id`,
  [id, user_id]);

  return result.rows[0];
};

// Active items with a due date on or before `today`, for every user (the
// scheduler isn't tied to one user). `limit` keeps one run bounded.
export const getDueRecurring = async (today: string, limit: number): Promise<DueRecurringRow[]> => {
  const result = await getPool().query(`
    SELECT
      id,
      user_id,
      frequency,
      day_of_month,
      month_of_year,
      to_char(start_date, 'YYYY-MM-DD') AS start_date,
      to_char(end_date, 'YYYY-MM-DD') AS end_date,
      to_char(next_run_date, 'YYYY-MM-DD') AS next_run_date
    FROM recurring_transactions
    WHERE active
      AND next_run_date IS NOT NULL
      AND next_run_date <= $1::date
    ORDER BY next_run_date, id
    LIMIT $2`,
  [today, limit]);

  return result.rows;
};

/**
 * Adds the transaction for one due date and moves the item on to `next_run_date`,
 * in one statement. It only does anything while the item is still active and
 * still due on `run_date`, so if two runs overlap, the second one adds nothing.
 * Returns the new transaction id, or undefined when nothing was added.
 *
 * Writes to `transactions` from this module because the insert and the
 * schedule move must succeed or fail together (no DB transaction needed).
 */
export const addDueTransaction = async (
  user_id: string,
  id: number,
  run_date: string,
  next_run_date: string | null
): Promise<{ transaction_id: string } | undefined> => {
  const result = await getPool().query(`
    WITH moved AS (
      UPDATE recurring_transactions
        SET next_run_date = $4::date,
            last_run_date = $3::date,
            updated_at = NOW()
        WHERE id = $1
          AND user_id = $2
          AND active
          AND next_run_date = $3::date
      RETURNING id, user_id, category_id, description, amount, saving_account_id
    )
    INSERT INTO transactions
      (category_id, description, amount, transaction_date, user_id, saving_account_id, is_withdrawal, recurring_id)
    SELECT
      m.category_id,
      m.description,
      m.amount,
      $3::date,
      m.user_id,
      CASE WHEN c.category_type = 'SAVING' THEN m.saving_account_id ELSE NULL END,
      FALSE,
      m.id
    FROM moved m
    JOIN categories c ON c.id = m.category_id
    RETURNING id AS transaction_id`,
  [id, user_id, run_date, next_run_date]);

  return result.rows[0];
};
