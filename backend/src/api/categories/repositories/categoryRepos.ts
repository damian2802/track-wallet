// backend\src\api\categories\repositories\categoryRepos.ts
import { getPool } from "../../../db/connection.js";
import {
  AddCategoryDto,
  Category,
  CategoryKey,
  CategoryType,
  UpdateCategoryDto,
} from "@project/shared-types/categories";

// Inserts the default categories for a new user (default_value = TRUE).
export const insertCategories = async (
  user_id: string,
  categories: { name: string; type: CategoryType; key: CategoryKey | null }[]
) => {
  const values: string[] = [];
  const params: (string | null)[] = [];

  categories.forEach((c, i) => {
    values.push(`($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4}, TRUE)`);
    params.push(c.name, c.type, c.key, user_id);
  });

  const result = await getPool().query(
    `INSERT INTO categories (category_name, category_type, category_key, user_id, default_value)
     VALUES ${values.join(", ")}
     RETURNING id`,
    params
  );

  return result.rows;
};

// Small by nature (a user's own categories), so not paginated.
export const getCategories = async (user_id: string): Promise<Category[]> => {
  const result = await getPool().query(`
    SELECT
      c.id,
      c.category_name,
      c.category_type,
      c.default_value,
      c.category_key,
      COUNT(t.id)::int AS transaction_count,
      (SELECT COUNT(*) FROM recurring_transactions r
        WHERE r.category_id = c.id AND r.user_id = c.user_id)::int AS recurring_count
    FROM categories c
    LEFT JOIN transactions t ON t.category_id = c.id AND t.user_id = c.user_id
    WHERE c.user_id = $1
    GROUP BY c.id
    ORDER BY c.category_name, c.id`,
  [user_id]);

  return result.rows;
};

export const getCategoryById = async (user_id: string, id: number): Promise<Category | undefined> => {
  const result = await getPool().query(`
    SELECT
      c.id,
      c.category_name,
      c.category_type,
      c.default_value,
      c.category_key,
      COUNT(t.id)::int AS transaction_count,
      (SELECT COUNT(*) FROM recurring_transactions r
        WHERE r.category_id = c.id AND r.user_id = c.user_id)::int AS recurring_count
    FROM categories c
    LEFT JOIN transactions t ON t.category_id = c.id AND t.user_id = c.user_id
    WHERE c.user_id = $1
      AND c.id = $2
    GROUP BY c.id`,
  [user_id, id]);

  return result.rows[0];
};

export const userCategoryExists = async (user_id: string, category_id: number) => {
  const result = await getPool().query(`
    SELECT 1 FROM categories WHERE id = $1 AND user_id = $2`,
  [category_id, user_id]);

  return result.rows.length > 0;
};

// undefined when the category doesn't exist for this user.
export const getCategoryKey = async (
  user_id: string,
  category_id: number
): Promise<{ category_key: CategoryKey | null; category_type: CategoryType } | undefined> => {
  const result = await getPool().query(`
    SELECT category_key, category_type FROM categories WHERE id = $1 AND user_id = $2`,
  [category_id, user_id]);

  return result.rows[0];
};

// Case-insensitive, ignoring the category being renamed (exclude_id).
export const categoryNameExists = async (user_id: string, name: string, exclude_id?: number) => {
  const result = await getPool().query(`
    SELECT 1 FROM categories
    WHERE user_id = $1
      AND LOWER(category_name) = LOWER($2)
      AND ($3::bigint IS NULL OR id <> $3)`,
  [user_id, name, exclude_id ?? null]);

  return result.rows.length > 0;
};

export const addCategory = async (user_id: string, dto: AddCategoryDto): Promise<{ id: string }> => {
  const result = await getPool().query(`
    INSERT INTO categories (category_name, category_type, user_id, default_value)
    VALUES ($1, $2, $3, FALSE)
    RETURNING id`,
  [dto.category_name, dto.category_type, user_id]);

  return result.rows[0];
};

export const updateCategory = async (user_id: string, dto: UpdateCategoryDto): Promise<{ id: string } | undefined> => {
  const fields: string[] = [];
  const params: (string | number)[] = [];

  if (dto.category_name !== undefined) {
    params.push(dto.category_name);
    fields.push(`category_name = $${params.length}`);
  }

  if (dto.category_type !== undefined) {
    params.push(dto.category_type);
    fields.push(`category_type = $${params.length}`);
  }

  params.push(dto.id, user_id);

  const result = await getPool().query(`
    UPDATE categories
      SET ${fields.join(", ")}
      WHERE id = $${params.length - 1} AND user_id = $${params.length}
    RETURNING id`, params);

  return result.rows[0];
};

interface DeletedCategoryRow {
  category_id: string;
  transaction_ids: string[];
  recurring_ids: string[];
}

// Deletes a non-default category. Its transactions and recurring items are
// first moved to `reassign_to`, or deleted when `delete_transactions` is set,
// in the same statement so it all succeeds or fails together. The FKs from
// transactions and recurring_transactions (NO ACTION) are checked at the end
// of the statement, after the move/delete.
export const deleteCategory = async (
  user_id: string,
  id: number,
  options: { reassign_to?: number; delete_transactions: boolean }
): Promise<DeletedCategoryRow | undefined> => {
  let transactionsStep = `SELECT NULL::bigint AS id WHERE FALSE`;
  let recurringStep = `SELECT NULL::bigint AS id WHERE FALSE`;
  const params: (string | number)[] = [user_id, id];

  if (options.reassign_to !== undefined) {
    params.push(options.reassign_to);
    transactionsStep = `
      UPDATE transactions
        SET category_id = $3, updated_at = NOW()
        WHERE user_id = $1 AND category_id = $2
      RETURNING id`;
    recurringStep = `
      UPDATE recurring_transactions
        SET category_id = $3, updated_at = NOW()
        WHERE user_id = $1 AND category_id = $2
      RETURNING id`;
  } else if (options.delete_transactions) {
    transactionsStep = `
      DELETE FROM transactions
        WHERE user_id = $1 AND category_id = $2
      RETURNING id`;
    recurringStep = `
      DELETE FROM recurring_transactions
        WHERE user_id = $1 AND category_id = $2
      RETURNING id`;
  }

  const result = await getPool().query(`
    WITH changed AS (${transactionsStep}),
    changed_recurring AS (${recurringStep}),
    deleted AS (
      DELETE FROM categories
        WHERE user_id = $1 AND id = $2 AND default_value = FALSE
      RETURNING id
    )
    SELECT
      d.id AS category_id,
      COALESCE((SELECT ARRAY_AGG(id ORDER BY id) FROM changed), '{}') AS transaction_ids,
      COALESCE((SELECT ARRAY_AGG(id ORDER BY id) FROM changed_recurring), '{}') AS recurring_ids
    FROM deleted d`,
  params);

  return result.rows[0];
};
