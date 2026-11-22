import { getPool } from "../../../db/connection.js";
import {
  AccountValuation,
  AddAccountValuationDto,
  AddSavingAccountDto,
  GetAccountValuationsDto,
  SavingAccountType,
  UpdateSavingAccountDto,
} from "@project/shared-types/savingAccounts";

// An account with the raw sums the service turns into contributed / value / gain.
export interface SavingAccountRow {
  id: string;
  name: string;
  account_type: SavingAccountType;
  archived: boolean;
  transaction_count: number;
  /** deposits - withdrawals, all time (NUMERIC as string). */
  contributed: string;
  /** Latest valuation, null without one. */
  last_value: string | null;
  last_valued_at: string | null;
  /** deposits - withdrawals dated after the latest valuation. */
  contributed_after: string;
}

// Only transactions still in a SAVING category count: a category whose type
// was changed away from SAVING keeps its stale links, but they're ignored.
// Small by nature (a user's own accounts), so not paginated.
const ACCOUNT_SELECT = `
  SELECT
    a.id,
    a.name,
    a.account_type,
    a.archived,
    COALESCE(s.transaction_count, 0) AS transaction_count,
    COALESCE(s.contributed, 0) AS contributed,
    lv.value AS last_value,
    to_char(lv.valuation_date, 'YYYY-MM-DD') AS last_valued_at,
    COALESCE(after.contributed, 0) AS contributed_after
  FROM saving_accounts a
  LEFT JOIN LATERAL (
    SELECT
      COUNT(*)::int AS transaction_count,
      SUM(CASE WHEN t.is_withdrawal THEN -t.amount ELSE t.amount END) AS contributed
    FROM transactions t
    JOIN categories c ON c.id = t.category_id
    WHERE t.saving_account_id = a.id
      AND t.user_id = a.user_id
      AND c.category_type = 'SAVING'
  ) s ON TRUE
  LEFT JOIN LATERAL (
    SELECT v.value, v.valuation_date
    FROM account_valuations v
    WHERE v.account_id = a.id
    ORDER BY v.valuation_date DESC, v.id DESC
    LIMIT 1
  ) lv ON TRUE
  LEFT JOIN LATERAL (
    SELECT SUM(CASE WHEN t.is_withdrawal THEN -t.amount ELSE t.amount END) AS contributed
    FROM transactions t
    JOIN categories c ON c.id = t.category_id
    WHERE t.saving_account_id = a.id
      AND t.user_id = a.user_id
      AND c.category_type = 'SAVING'
      AND lv.valuation_date IS NOT NULL
      AND t.transaction_date::date > lv.valuation_date
  ) after ON TRUE`;

export const getSavingAccounts = async (user_id: string): Promise<SavingAccountRow[]> => {
  const result = await getPool().query(`
    ${ACCOUNT_SELECT}
    WHERE a.user_id = $1
    ORDER BY a.archived, LOWER(a.name), a.id`,
  [user_id]);

  return result.rows;
};

export const getSavingAccountById = async (user_id: string, id: number): Promise<SavingAccountRow | undefined> => {
  const result = await getPool().query(`
    ${ACCOUNT_SELECT}
    WHERE a.user_id = $1
      AND a.id = $2`,
  [user_id, id]);

  return result.rows[0];
};

// Case-insensitive, ignoring the account being renamed (exclude_id).
export const accountNameExists = async (user_id: string, name: string, exclude_id?: number) => {
  const result = await getPool().query(`
    SELECT 1 FROM saving_accounts
    WHERE user_id = $1
      AND LOWER(name) = LOWER($2)
      AND ($3::bigint IS NULL OR id <> $3)`,
  [user_id, name, exclude_id ?? null]);

  return result.rows.length > 0;
};

export const addSavingAccount = async (user_id: string, dto: AddSavingAccountDto): Promise<{ id: string }> => {
  const result = await getPool().query(`
    INSERT INTO saving_accounts (user_id, name, account_type)
    VALUES ($1, $2, $3)
    RETURNING id`,
  [user_id, dto.name, dto.account_type]);

  return result.rows[0];
};

export const updateSavingAccount = async (
  user_id: string,
  dto: UpdateSavingAccountDto
): Promise<{ id: string } | undefined> => {
  const fields: string[] = [];
  const params: (string | number | boolean)[] = [];

  const set = (column: string, value: string | boolean) => {
    params.push(value);
    fields.push(`${column} = $${params.length}`);
  };

  if (dto.name !== undefined) set("name", dto.name);
  if (dto.account_type !== undefined) set("account_type", dto.account_type);
  if (dto.archived !== undefined) set("archived", dto.archived);

  params.push(dto.id, user_id);

  const result = await getPool().query(`
    UPDATE saving_accounts
      SET ${fields.join(", ")}
      WHERE id = $${params.length - 1} AND user_id = $${params.length}
    RETURNING id`, params);

  return result.rows[0];
};

// Only deletes an account with no transactions still in a SAVING category.
// Stale links (category type changed) are cleared by ON DELETE SET NULL, and
// its valuations go with it (ON DELETE CASCADE).
export const deleteSavingAccount = async (user_id: string, id: number): Promise<{ account_id: string } | undefined> => {
  const result = await getPool().query(`
    DELETE FROM saving_accounts a
    WHERE a.user_id = $1
      AND a.id = $2
      AND NOT EXISTS (
        SELECT 1 FROM transactions t
        JOIN categories c ON c.id = t.category_id
        WHERE t.saving_account_id = a.id AND c.category_type = 'SAVING'
      )
    RETURNING a.id AS account_id`,
  [user_id, id]);

  return result.rows[0];
};

// ---- valuations ----

const VALUATION_COLUMNS = `
  v.id,
  v.account_id,
  to_char(v.valuation_date, 'YYYY-MM-DD') AS valuation_date,
  v.value`;

export const getValuations = async (user_id: string, account_id: number, dto: GetAccountValuationsDto) => {
  const params: (string | number)[] = [user_id, account_id];
  let cursor = "";

  if (dto.last_valuation_date !== undefined && dto.last_id !== undefined) {
    params.push(dto.last_valuation_date, dto.last_id);
    cursor = `AND (v.valuation_date, v.id) < ($3::date, $4::bigint)`;
  }

  // Fetch one extra row to know whether another page exists.
  params.push(dto.limit + 1);

  const result = await getPool().query(`
    SELECT ${VALUATION_COLUMNS}
    FROM account_valuations v
    JOIN saving_accounts a ON a.id = v.account_id
    WHERE a.user_id = $1
      AND v.account_id = $2
      ${cursor}
    ORDER BY v.valuation_date DESC, v.id DESC
    LIMIT $${params.length}`, params);

  const hasMore = result.rows.length > dto.limit;
  const rows: AccountValuation[] = hasMore ? result.rows.slice(0, dto.limit) : result.rows;
  const lastRow = rows[rows.length - 1];
  const nextCursor = hasMore
    ? { last_id: lastRow.id, last_valuation_date: lastRow.valuation_date }
    : null;

  return { rows, nextCursor };
};

// Inserts only when the account is the user's (no row returned otherwise).
export const addValuation = async (
  user_id: string,
  dto: AddAccountValuationDto
): Promise<AccountValuation | undefined> => {
  const result = await getPool().query(`
    WITH saved AS (
      INSERT INTO account_valuations (account_id, valuation_date, value)
      SELECT a.id, $3::date, $4::numeric
      FROM saving_accounts a
      WHERE a.id = $2 AND a.user_id = $1
      RETURNING *
    )
    SELECT ${VALUATION_COLUMNS} FROM saved v`,
  [user_id, dto.account_id, dto.valuation_date, dto.value]);

  return result.rows[0];
};

export const deleteValuation = async (
  user_id: string,
  account_id: number,
  valuation_id: number
): Promise<{ valuation_id: string } | undefined> => {
  const result = await getPool().query(`
    DELETE FROM account_valuations v
    USING saving_accounts a
    WHERE a.id = v.account_id
      AND a.user_id = $1
      AND v.account_id = $2
      AND v.id = $3
    RETURNING v.id AS valuation_id`,
  [user_id, account_id, valuation_id]);

  return result.rows[0];
};

// Sum of current values of the user's active accounts, for net worth. Uses
// the same rules as one account's current_value.
export const getActiveAccounts = async (user_id: string): Promise<SavingAccountRow[]> => {
  const result = await getPool().query(`
    ${ACCOUNT_SELECT}
    WHERE a.user_id = $1
      AND a.archived = FALSE`,
  [user_id]);

  return result.rows;
};
