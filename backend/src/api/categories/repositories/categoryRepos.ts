// backend\src\api\categories\repositories\categoryRepos.ts
import { getPool } from "../../../db/connection.js";
import { AddCategoryDto, Category, CategoryType, GetUserCategories, UpdateCategoryDto } from "@project/shared-types";

// Inserts the default categories for a new user (default_value = TRUE).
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
     RETURNING id`,
    params
  );

  return result.rows;
};

// Shape of the older GET /api/transactions/categories (no transaction_count).
export const getUserCategoryList = async (user_id: string): Promise<GetUserCategories[]> => {
  const result = await getPool().query(`
    SELECT id, category_name, category_type, default_value
    FROM categories
    WHERE user_id = $1
    ORDER BY category_name, id`,
  [user_id]);

  return result.rows;
};

// Small by nature (a user's own categories), so not paginated.
const CATEGORY_SELECT = `
  SELECT
    c.id,
    c.category_name,
    c.category_type,
    c.default_value,
    COUNT(t.id)::int AS transaction_count
  FROM categories c
  LEFT JOIN transactions t ON t.category_id = c.id AND t.user_id = c.user_id`;

export const getCategories = async (user_id: string): Promise<Category[]> => {
  const result = await getPool().query(`
    ${CATEGORY_SELECT}
    WHERE c.user_id = $1
    GROUP BY c.id
    ORDER BY c.category_name, c.id`,
  [user_id]);

  return result.rows;
};

export const getCategoryById = async (user_id: string, id: number): Promise<Category | undefined> => {
  const result = await getPool().query(`
    ${CATEGORY_SELECT}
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
}

// Deletes a non-default category. Its transactions are first moved to
// `reassign_to`, or deleted when `delete_transactions` is set, in the same
// statement so it all succeeds or fails together. The transactions FK
// (NO ACTION) is checked at the end of the statement, after the move/delete.
export const deleteCategory = async (
  user_id: string,
  id: number,
  options: { reassign_to?: number; delete_transactions: boolean }
): Promise<DeletedCategoryRow | undefined> => {
  let transactionsStep = `SELECT NULL::bigint AS id WHERE FALSE`;
  const params: (string | number)[] = [user_id, id];

  if (options.reassign_to !== undefined) {
    params.push(options.reassign_to);
    transactionsStep = `
      UPDATE transactions
        SET category_id = $3, updated_at = NOW()
        WHERE user_id = $1 AND category_id = $2
      RETURNING id`;
  } else if (options.delete_transactions) {
    transactionsStep = `
      DELETE FROM transactions
        WHERE user_id = $1 AND category_id = $2
      RETURNING id`;
  }

  const result = await getPool().query(`
    WITH changed AS (${transactionsStep}),
    deleted AS (
      DELETE FROM categories
        WHERE user_id = $1 AND id = $2 AND default_value = FALSE
      RETURNING id
    )
    SELECT
      d.id AS category_id,
      COALESCE((SELECT ARRAY_AGG(id ORDER BY id) FROM changed), '{}') AS transaction_ids
    FROM deleted d`,
  params);

  return result.rows[0];
};
