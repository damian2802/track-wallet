import { getPool } from "../../../db/connection.js";
import { CategoryType } from "@project/shared-types/categories";

// Sum of the user's transactions of one category type, optionally for one
// month. A withdrawal from a saving account counts as minus its amount.
export const getTotalAmount = async (user_id: string, type: CategoryType, month?: string) => {
  const conditions = ['t.user_id = $1', 'c.category_type = $2'];
  const params: string[] = [user_id, type];

  if (month) {
    params.push(month);
    conditions.push(`DATE_TRUNC('month', t.transaction_date) = DATE_TRUNC('month', $${params.length}::date)`);
  }

  const result = await getPool().query(
    `SELECT COALESCE(SUM(
       CASE WHEN c.category_type = 'SAVING' AND t.is_withdrawal THEN -t.amount ELSE t.amount END
     ), 0) AS total
     FROM transactions t
     LEFT JOIN categories c ON t.category_id = c.id
     WHERE ${conditions.join(' AND ')}`,
    params
  );

  return result.rows[0].total;
};

export interface CategoryBreakdownRow {
  category_id: string;
  category_name: string;
  total: string;
  transaction_count: number;
  slot: string;
}

// Per-category totals of one type, optionally for one month, largest first.
// `slot` is the category's position among the user's categories of this type
// (oldest first), used for a colour that doesn't change between months.
export const getCategoryBreakdown = async (
  user_id: string,
  type: CategoryType,
  month?: string
): Promise<CategoryBreakdownRow[]> => {
  const params: string[] = [user_id, type];
  let monthFilter = "";
  if (month) {
    params.push(month);
    monthFilter = `AND DATE_TRUNC('month', t.transaction_date) = DATE_TRUNC('month', $3::date)`;
  }

  const result = await getPool().query(
    `WITH slots AS (
       SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS slot
       FROM categories
       WHERE user_id = $1 AND category_type = $2
     )
     SELECT
       c.id AS category_id,
       c.category_name,
       SUM(t.amount) AS total,
       COUNT(t.id)::int AS transaction_count,
       s.slot
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     JOIN slots s ON s.id = c.id
     WHERE t.user_id = $1
       AND c.category_type = $2
       ${monthFilter}
     GROUP BY c.id, c.category_name, s.slot
     ORDER BY SUM(t.amount) DESC, c.category_name, c.id`,
    params
  );

  return result.rows;
};
