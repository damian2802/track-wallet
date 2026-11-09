// backend\src\api\dashboard\repositories\dashboardRepos.ts
import { getPool } from "../../../db/connection.js";
import { CategoryType } from "@project/shared-types";

// Sum of the user's transactions of one category type, optionally for one month.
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
