// ---- transactions ----

export const CATEGORY_TYPES = ["INCOME", "EXPENSE"] as const;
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

// ---- dashboard ----

// Response for GET /api/dashboard (optional ?month=YYYY-MM-DD).
export interface GetDashboardDataResponse {
  total_income: number;
  total_expense: number;
  total_balance: number;
}
