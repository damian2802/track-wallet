// Types for the categories module (backend/src/api/categories).

export const CATEGORY_TYPES = ["INCOME", "EXPENSE", "SAVING"] as const;
export type CategoryType = typeof CATEGORY_TYPES[number];

export const CATEGORY_NAME_MAX_LENGTH = 50;

// Marks special default categories, so renaming them doesn't break anything.
// FUEL: transactions carry fuel details. MAINTENANCE: transactions are linked
// to a car (maintenance_logs).
export const CATEGORY_KEYS = ["FUEL", "MAINTENANCE"] as const;
export type CategoryKey = typeof CATEGORY_KEYS[number];

// Row returned by GET /api/categories, and by create/update.
// transaction_count / recurring_count are how many of the user's transactions
// and recurring items use the category.
export interface Category {
  id: string;
  category_name: string;
  category_type: CategoryType;
  default_value: boolean;
  category_key: CategoryKey | null;
  transaction_count: number;
  recurring_count: number;
}

export interface AddCategoryDto {
  category_name: string;
  category_type: CategoryType;
}

// Default categories can be renamed, but their type can't change.
export interface UpdateCategoryDto {
  id: number;
  category_name?: string;
  category_type?: CategoryType;
}

// DELETE /api/categories/:id. Default categories can't be deleted. A category
// with transactions or recurring items needs one of `reassign_to` (move them
// to another category of the same type) or `delete_transactions` (delete them too).
export interface DeleteCategoryDto {
  id: number;
  reassign_to?: number;
  delete_transactions: boolean;
}

// Response for DELETE /api/categories/:id: the ids of the transactions that
// were moved to `reassigned_to`, or deleted, so the client can update its list.
// The same for the category's recurring items.
export interface DeleteCategoryResponse {
  category_id: string;
  reassigned_to: string | null;
  moved_transaction_ids: string[];
  deleted_transaction_ids: string[];
  moved_recurring_ids: string[];
  deleted_recurring_ids: string[];
}
