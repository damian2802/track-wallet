// backend\src\api\transactions\repositories\transactionRepos.ts
import { getPool } from "../../../db/connection.js";
import { AddUserTransactionsDto, GetUserTransactionsDto, UpdateUserTransactionsDto } from "@project/shared-types";

const DEFAULT_CATEGORIES = [
  { name: "Salary", type: "INCOME" },
  { name: "Subscription", type: "EXPENSE" },
  { name: "Dept", type: "EXPENSE" },
  { name: "Saving", type: "EXPENSE" },
  { name: "Investment", type: "EXPENSE" },
  { name: "Food & Drinks", type: "EXPENSE" },
  { name: "Travel & Transport", type: "EXPENSE" },
  { name: "Car Maintainance", type: "EXPENSE" },
  { name: "Personal Care", type: "EXPENSE"},
];

export const createInitialCategories = async (user_id: string) => {
  const values: string[] = [];
  const params: (string | null)[] = [];

  DEFAULT_CATEGORIES.forEach((c, i) => {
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

  const result = await getPool().query(`
    SELECT t.id AS transaction_id, t.*, c.*
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    WHERE t.user_id = $1
      ${cursor}
    ORDER BY t.transaction_date DESC, t.id DESC
    LIMIT 20`, params);

  const rows = result.rows;
  const hasMore = rows.length === dto.limit;          // full page => probably more
  const lastRow = rows[rows.length - 1];
  const nextCursor = hasMore && lastRow
    ? { last_id: lastRow.transaction_id, last_transaction_date: lastRow.transaction_date }
    : null;

  return { rows, nextCursor };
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
    SELECT * FROM categories WHERE user_id = $1`, 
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

  if (fields.length === 0) {
    return undefined;
  }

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
    RETURNING *`, 
  [user_id, id]);

  return result.rows[0];
};

export const getTotalAmount = async (user_id: string, type: string, month?: string) => {
  const conditions = ['t.user_id = $1', 'c.category_type = $2'];
  const params: (string | undefined)[] = [user_id, type];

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

