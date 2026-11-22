// Types for the transactions module (backend/src/api/transactions).
import type { CategoryType } from "../categories/index.ts";
import type { FuelInfo, FuelPayload, MaintenanceInfo, MaintenancePayload } from "../vehicles/index.ts";
import type { SavingInfo, SavingPayload } from "../savingAccounts/index.ts";

// Filters for GET /api/transactions/data, all optional and combined with AND.
export interface TransactionFilters {
  /** Text in the description, case-insensitive. */
  q?: string;
  type?: CategoryType;
  /** Any of these categories. */
  category_ids?: number[];
  /** First and last day to include, YYYY-MM-DD. */
  from?: string;
  to?: string;
  min_amount?: number;
  max_amount?: number;
  /** true: only added by a recurring item; false: only typed in. */
  recurring?: boolean;
  /** Only the deposits/withdrawals linked to this saving account. */
  saving_account_id?: number;
  /** Only this car's fuel fills and maintenance. */
  vehicle_id?: number;
}

export interface GetUserTransactionsDto extends TransactionFilters {
  last_id?: number;
  last_transaction_date?: string;
  limit: number;
}

// What the whole filtered list adds up to (not just the page). saving =
// deposits - withdrawals.
export interface TransactionSummary {
  count: number;
  income: number;
  expense: number;
  saving: number;
}

export interface AddUserTransactionsDto {
  category_id: number;
  description: string;
  amount: number;
  transaction_date: string;
  /** Required when the category is the Fuel category, rejected otherwise. */
  fuel?: FuelPayload;
  /** Required when the category is Car Maintenance, rejected otherwise. */
  maintenance?: MaintenancePayload;
  /** Only for SAVING categories; without it a saving is an unlinked deposit. */
  saving?: SavingPayload;
}

export interface UpdateUserTransactionsDto {
   id: number;
   category_id?: number;
   description?: string;
   amount?: number;
   transaction_date?: string;
   /**
    * Required when the transaction becomes a fuel transaction, rejected when
    * the category isn't Fuel. Moving a fuel transaction to another category
    * deletes its fuel details.
    */
   fuel?: FuelPayload;
   /**
    * Required when the transaction becomes a Car Maintenance one, rejected
    * otherwise. Moving it to another category deletes the link to the car.
    */
   maintenance?: MaintenancePayload;
   /**
    * Only for SAVING categories. Omit it to keep the saved account and
    * direction. Moving a transaction away from a SAVING category clears them.
    */
   saving?: SavingPayload;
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
  /** Set only for fuel transactions (category key FUEL). */
  fuel: FuelInfo | null;
  /** Set only for Car Maintenance transactions (category key MAINTENANCE). */
  maintenance: MaintenanceInfo | null;
  /** Set for every transaction in a SAVING category, null otherwise. */
  saving: SavingInfo | null;
  /** The recurring item this transaction was added from, null when typed in by hand. */
  recurring_id: string | null;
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
  /** Totals of everything that matches the filters; only on the first page (no cursor), null after. */
  summary: TransactionSummary | null;
}

// Response for DELETE /api/transactions/data/:id.
export interface DeleteUserTransactionsResponse {
  transaction_id: string;
}
