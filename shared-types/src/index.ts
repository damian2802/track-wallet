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

export interface GetUserCategories {
  id: number;
  category_name: string;
  default_value: boolean;
}

export interface UpdateUserTransactionsDto {
   id: string;
   category_id?: number;
   description?: string;
   amount?: number;
   transaction_date?: string;
}

// Row returned by GET /api/transactions/data (transactions joined with
// categories). The transaction id is exposed as `transaction_id` because the
// joined category id overwrites `id` in the result row.
export interface Transaction {
  transaction_id: number;
  category_id: number;
  description: string;
  amount: string;
  transaction_date: string;
  category_name: string | null;
  category_type: string | null;
}

export interface TransactionCursor {
  last_id: number;
  last_transaction_date: string;
}

// Paginated response shape for GET /api/transactions/data.
export interface GetUserTransactionsResponse {
  rows: Transaction[];
  nextCursor: TransactionCursor | null;
}

export interface GetDashboardDataResponse {
  total_income: number;
  total_expense: number;
  total_balance: number;
}