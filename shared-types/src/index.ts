// ---- transactions ----

export const CATEGORY_TYPES = ["INCOME", "EXPENSE", "SAVING"] as const;
export type CategoryType = typeof CATEGORY_TYPES[number];

export interface GetUserTransactionsDto {
  last_id?: number;
  last_transaction_date?: string;
  limit: number;
}

export interface AddUserTransactionsDto {
  category_id: number;
  description: string;
  amount: number;
  transaction_date: string;
}

// Row returned by GET /api/transactions/categories.
export interface GetUserCategories {
  id: string;
  category_name: string;
  category_type: CategoryType;
  default_value: boolean;
}

export interface UpdateUserTransactionsDto {
   id: number;
   category_id?: number;
   description?: string;
   amount?: number;
   transaction_date?: string;
}

// Row returned by GET /api/transactions/data (transactions joined with
// categories), and by create/update. The transaction id is exposed as
// `transaction_id` so it can't be confused with the category id.
// Ids are BIGINT columns, which pg returns as strings (like NUMERIC `amount`).
export interface Transaction {
  transaction_id: string;
  category_id: string;
  description: string;
  amount: string;
  transaction_date: string;
  category_name: string | null;
  category_type: CategoryType | null;
}

// nextCursor in the response. last_id is the BIGINT id, sent back as a string.
export interface TransactionCursor {
  last_id: string;
  last_transaction_date: string;
}

// Paginated response shape for GET /api/transactions/data.
export interface GetUserTransactionsResponse {
  rows: Transaction[];
  nextCursor: TransactionCursor | null;
}

// Response for DELETE /api/transactions/data/:id.
export interface DeleteUserTransactionsResponse {
  transaction_id: string;
}

// ---- categories ----

export const CATEGORY_NAME_MAX_LENGTH = 50;

// Row returned by GET /api/categories, and by create/update.
// transaction_count is how many of the user's transactions use the category.
export interface Category {
  id: string;
  category_name: string;
  category_type: CategoryType;
  default_value: boolean;
  transaction_count: number;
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
// with transactions needs one of `reassign_to` (move them to another category
// of the same type) or `delete_transactions` (delete them too).
export interface DeleteCategoryDto {
  id: number;
  reassign_to?: number;
  delete_transactions: boolean;
}

// Response for DELETE /api/categories/:id: the ids of the transactions that
// were moved to `reassigned_to`, or deleted, so the client can update its list.
export interface DeleteCategoryResponse {
  category_id: string;
  reassigned_to: string | null;
  moved_transaction_ids: string[];
  deleted_transaction_ids: string[];
}

// ---- dashboard ----

// Response for GET /api/dashboard (optional ?month=YYYY-MM-DD).
// total_balance = total_income - total_expense - total_saving.
export interface GetDashboardDataResponse {
  total_income: number;
  total_expense: number;
  total_saving: number;
  total_balance: number;
}
