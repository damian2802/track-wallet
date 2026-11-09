// backend\src\api\transactions\repositories\transactionRepos.ts
import { getPool } from "../../../db/connection.js";
import { AddUserTransactionsDto, CategoryType, GetUserTransactionsDto, UpdateUserTransactionsDto } from "@project/shared-types";

export const insertCategories = async (
  user_id: string,
  categories: { name: string; type: CategoryType }[]
) => {
  const values: string[] = [];
  const params: string[] = [];

  categories.forEach((c, i) => {
    values.push(`($${i * 3 + 1}, $${i * 3 + 2}, $${i * 3 + 3}, TRUE)`);
    params.push(c.name, c.type, user_id);
  });

  const result = await getPool().query(
    `INSERT INTO categories (category_name, category_type, user_id, default_value)
     VALUES ${values.join(", ")}
     RETURNING *`,
    params
  );

  return result.rows;
};

export const getUserTransactions = async (user_id: string, dto: GetUserTransactionsDto) => {
  const params: (string | number)[] = [user_id];
  let cursor = "";

  if (dto.last_transaction_date !== undefined && dto.last_id !== undefined) {
    params.push(dto.last_transaction_date, dto.last_id);
    cursor = `AND (t.transaction_date, t.id) < ($2, $3)`;
  }

  // Fetch one extra row to know whether another page exists.
  params.push(dto.limit + 1);

  const result = await getPool().query(`
    SELECT
      t.id AS transaction_id,
      t.category_id,
      t.description,
      t.amount,
      t.transaction_date,
      c.category_name,
      c.category_type
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE t.user_id = $1
      ${cursor}
    ORDER BY t.transaction_date DESC, t.id DESC
    LIMIT $${params.length}`, params);

  const hasMore = result.rows.length > dto.limit;
  const rows = hasMore ? result.rows.slice(0, dto.limit) : result.rows;
  const lastRow = rows[rows.length - 1];
  const nextCursor = hasMore
    ? { last_id: lastRow.transaction_id, last_transaction_date: lastRow.transaction_date }
    : null;

  return { rows, nextCursor };
};

export const getUserTransactionById = async (user_id: string, id: number) => {
  const result = await getPool().query(`
    SELECT
      t.id AS transaction_id,
      t.category_id,
      t.description,
      t.amount,
      t.transaction_date,
      c.category_name,
      c.category_type
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE t.user_id = $1
      AND t.id = $2`,
  [user_id, id]);

  return result.rows[0];
};

export const userCategoryExists = async (user_id: string, category_id: number) => {
  const result = await getPool().query(`
    SELECT 1 FROM categories WHERE id = $1 AND user_id = $2`,
  [category_id, user_id]);

  return result.rows.length > 0;
};

export const addUserTransactions = async (user_id: string, dto: AddUserTransactionsDto) => {
  const result = await getPool().query(`
      INSERT INTO transactions
      (category_id, description, amount, transaction_date, user_id)
      VALUES ($1, $2, $3, $4, $5)
    RETURNING *`, 
    [dto.category_id, dto.description, dto.amount, dto.transaction_date, user_id]);

  return result.rows[0];
};

export const getUserCategories = async (user_id: string) => {
  const result = await getPool().query(`
    SELECT id, category_name, category_type, default_value
    FROM categories
    WHERE user_id = $1
    ORDER BY category_name, id`,
  [user_id]);

  return result.rows;
};

export const updateUserTransactions = async (user_id: string, dto: UpdateUserTransactionsDto) => {
  const fields: string[] = [];
  const params: (string | number)[] = [];

  if (dto.category_id !== undefined) {
    params.push(dto.category_id);
    fields.push(`category_id = $${params.length}`);
  }

  if (dto.description !== undefined) {
    params.push(dto.description);
    fields.push(`description = $${params.length}`);
  }

  if (dto.amount !== undefined) {
    params.push(dto.amount);
    fields.push(`amount = $${params.length}`);
  }

  if (dto.transaction_date !== undefined) {
    params.push(dto.transaction_date);
    fields.push(`transaction_date = $${params.length}`);
  }

  fields.push(`updated_at = NOW()`);
  params.push(dto.id, user_id);

  const result = await getPool().query(`
    UPDATE transactions
      SET ${fields.join(", ")}
      WHERE id = $${params.length - 1} AND user_id = $${params.length}
    RETURNING *`, params);

  return result.rows[0];
};

export const deleteUserTransactions = async (user_id: string, id: number) => {
  const result = await getPool().query(`
    DELETE FROM transactions
    WHERE user_id = $1
    AND id = $2
    RETURNING id AS transaction_id`,
  [user_id, id]);

  return result.rows[0];
};

export const getTotalAmount = async (user_id: string, type: CategoryType, month?: string) => {
  const conditions = ['t.user_id = $1', 'c.category_type = $2'];
  const params: string[] = [user_id, type];

  if (month) {
    params.push(month);
    conditions.push(`DATE_TRUNC('month', t.transaction_date) = DATE_TRUNC('month', $${params.length}::date)`);
  }

  const result = await getPool().query(
    `SELECT COALESCE(SUM(t.amount), 0) AS total
     FROM transactions t
     LEFT JOIN categories c ON t.category_id = c.id
     WHERE ${conditions.join(' AND ')}`,
    params
  );

  return result.rows[0].total;
};
