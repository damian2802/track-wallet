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
