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
  /** Required when the category is the Fuel category, rejected otherwise. */
  fuel?: FuelPayload;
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

// Marks special default categories, so renaming them doesn't break anything.
export const CATEGORY_KEYS = ["FUEL"] as const;
export type CategoryKey = typeof CATEGORY_KEYS[number];

// Row returned by GET /api/categories, and by create/update.
// transaction_count is how many of the user's transactions use the category.
export interface Category {
  id: string;
  category_name: string;
  category_type: CategoryType;
  default_value: boolean;
  category_key: CategoryKey | null;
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

// ---- vehicles & fuel ----

export const FUEL_TYPES = ["PETROL", "DIESEL"] as const;
export type FuelType = typeof FUEL_TYPES[number];

export const VEHICLE_NAME_MAX_LENGTH = 50;
export const VEHICLE_PLATE_MAX_LENGTH = 15;
export const TANK_CAPACITY_MIN_L = 1;
export const TANK_CAPACITY_MAX_L = 200;
export const TRIP_KM_MAX = 5000;

// The newest fill of a vehicle (by date, then id).
export interface LastFill {
  transaction_id: string;
  transaction_date: string;
  liters: string;
  trip_km: string | null;
}

// Row returned by GET /api/vehicles, and by create/update.
// NUMERIC columns come back as strings (tank_capacity_l: "40.0").
export interface Vehicle {
  id: string;
  name: string;
  plate: string | null;
  fuel_type: FuelType;
  tank_capacity_l: string | null;
  archived: boolean;
  fuel_log_count: number;
  last_fill: LastFill | null;
}

export interface AddVehicleDto {
  name: string;
  plate: string | null;
  fuel_type: FuelType;
  tank_capacity_l: number | null;
}

export interface UpdateVehicleDto {
  id: number;
  name?: string;
  plate?: string | null;
  fuel_type?: FuelType;
  tank_capacity_l?: number | null;
  archived?: boolean;
}

// Response for DELETE /api/vehicles/:id (only cars without fuel fills).
export interface DeleteVehicleResponse {
  vehicle_id: string;
}

// `fuel` in a create/update transaction request.
export interface FuelPayload {
  vehicle_id: number;
  liters: number;
  is_full: boolean;
  /**
   * Km driven from this fill to the next one. Usually filled in at the next
   * fill through `previous_trip_km`. On update, omit it to keep the saved
   * value, or send null to clear it.
   */
  trip_km?: number | null;
  /** Saved onto this car's fill before this one, when that fill has no km yet. */
  previous_trip_km?: number;
}

// `fuel` on a Transaction.
export interface FuelInfo {
  vehicle_id: string;
  vehicle_name: string;
  liters: string;
  is_full: boolean;
  trip_km: string | null;
}

// GET /api/vehicles/:id/fuel-logs (same cursor as GET /api/transactions/data).
export type GetFuelLogsDto = GetUserTransactionsDto;

// A fill in GET /api/vehicles/:id/fuel-logs. km_per_l and rm_per_km are set
// only on a fill that ends a full-to-full segment (null otherwise).
export interface FuelLog {
  transaction_id: string;
  transaction_date: string;
  description: string;
  amount: string;
  liters: string;
  is_full: boolean;
  trip_km: string | null;
  rm_per_l: number;
  km_per_l: number | null;
  rm_per_km: number | null;
}

export interface GetFuelLogsResponse {
  rows: FuelLog[];
  nextCursor: TransactionCursor | null;
}

// GET /api/vehicles/:id/fuel-stats and GET /api/vehicles/fuel-stats (all
// cars), optional ?month=YYYY-MM. Numbers that can't be worked out are null.
export interface FuelStats {
  fill_count: number;
  total_liters: number;
  total_cost: number;
  /** Sum of trip_km of the fills in the period that have km. */
  total_km: number;
  /** Full-to-full average; approximate (km_per_l_is_approx) with fewer than two full fills. */
  avg_km_per_l: number | null;
  km_per_l_is_approx: boolean;
  rm_per_km: number | null;
  avg_rm_per_l: number | null;
  last_rm_per_l: number | null;
  /** tank_capacity_l x last_rm_per_l; null without a tank size, and for all cars. */
  full_tank_cost: number | null;
}
