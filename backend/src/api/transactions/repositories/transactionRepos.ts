// backend\src\api\transactions\repositories\transactionRepos.ts
import { getPool } from "../../../db/connection.js";
import {
  AddUserTransactionsDto,
  GetUserTransactionsDto,
  TransactionFilters,
  TransactionSummary,
  UpdateUserTransactionsDto,
} from "@project/shared-types/transactions";

type Param = string | number | boolean | null;

// The fuel log to save with a transaction, already checked by the service.
// `previous` writes the km onto the car's previous fill (only if it has none).
export interface FuelWrite {
  vehicle_id: number;
  liters: number;
  is_full: boolean;
  trip_km: number | null;
  previous: { transaction_id: string; trip_km: number } | null;
}

// On update: replace the fuel log, delete it (category moved away from Fuel),
// or leave it as it is.
export type FuelChange = { type: "upsert"; fuel: FuelWrite } | { type: "delete" } | { type: "keep" };

// The car (and odometer) of a Car Maintenance transaction, already checked by the service.
export interface MaintenanceWrite {
  vehicle_id: number;
  odometer_km: number | null;
}

// On update: replace the maintenance link, delete it (category moved away
// from Car Maintenance), or leave it as it is.
export type MaintenanceChange = { type: "upsert"; maintenance: MaintenanceWrite } | { type: "delete" } | { type: "keep" };

// The saving account link and direction, already checked by the service.
// { account_id: null, is_withdrawal: false } is a plain (unlinked) deposit.
export interface SavingWrite {
  account_id: number | null;
  is_withdrawal: boolean;
}

const TRANSACTION_SELECT = `
  SELECT
    t.id AS transaction_id,
    t.category_id,
    t.description,
    t.amount,
    t.transaction_date,
    c.category_name,
    c.category_type,
    CASE WHEN f.transaction_id IS NULL THEN NULL ELSE json_build_object(
      'vehicle_id', f.vehicle_id::text,
      'vehicle_name', v.name,
      'liters', f.liters::text,
      'is_full', f.is_full,
      'trip_km', f.trip_km::text
    ) END AS fuel,
    CASE WHEN m.transaction_id IS NULL THEN NULL ELSE json_build_object(
      'vehicle_id', m.vehicle_id::text,
      'vehicle_name', mv.name,
      'odometer_km', m.odometer_km::text
    ) END AS maintenance,
    CASE WHEN c.category_type = 'SAVING' THEN json_build_object(
      'account_id', t.saving_account_id::text,
      'account_name', sa.name,
      'is_withdrawal', t.is_withdrawal
    ) ELSE NULL END AS saving,
    t.recurring_id
  FROM transactions t
  LEFT JOIN categories c ON t.category_id = c.id
  LEFT JOIN fuel_logs f ON f.transaction_id = t.id
  LEFT JOIN vehicles v ON v.id = f.vehicle_id
  LEFT JOIN maintenance_logs m ON m.transaction_id = t.id
  LEFT JOIN vehicles mv ON mv.id = m.vehicle_id
  LEFT JOIN saving_accounts sa ON sa.id = t.saving_account_id`;

// A search for "50%" or "a_b" matches those characters literally.
const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;

/**
 * The WHERE conditions for the filters (they follow `t.user_id = $1`), with
 * every value pushed into `params`. Needs the aliases t (transactions),
 * c (categories), f (fuel_logs) and m (maintenance_logs).
 */
const filterConditions = (filters: TransactionFilters, params: Param[]): string => {
  const p = (value: Param) => {
    params.push(value);
    return `$${params.length}`;
  };
  const conditions: string[] = [];

  if (filters.q !== undefined) conditions.push(`t.description ILIKE ${p(likePattern(filters.q))} ESCAPE '\\'`);
  if (filters.type !== undefined) conditions.push(`c.category_type = ${p(filters.type)}`);
  if (filters.category_ids !== undefined) {
    conditions.push(`t.category_id = ANY(string_to_array(${p(filters.category_ids.join(","))}, ',')::bigint[])`);
  }
  if (filters.from !== undefined) conditions.push(`t.transaction_date >= ${p(filters.from)}::date`);
  if (filters.to !== undefined) conditions.push(`t.transaction_date < ${p(filters.to)}::date + 1`);
  if (filters.min_amount !== undefined) conditions.push(`t.amount >= ${p(filters.min_amount)}`);
  if (filters.max_amount !== undefined) conditions.push(`t.amount <= ${p(filters.max_amount)}`);
  if (filters.recurring !== undefined) {
    conditions.push(filters.recurring ? "t.recurring_id IS NOT NULL" : "t.recurring_id IS NULL");
  }
  if (filters.saving_account_id !== undefined) {
    conditions.push(`t.saving_account_id = ${p(filters.saving_account_id)} AND c.category_type = 'SAVING'`);
  }
  if (filters.vehicle_id !== undefined) {
    const car = p(filters.vehicle_id);
    conditions.push(`(f.vehicle_id = ${car} OR m.vehicle_id = ${car})`);
  }

  return conditions.map((condition) => `AND ${condition}`).join("\n      ");
};

export const getUserTransactions = async (user_id: string, dto: GetUserTransactionsDto) => {
  const params: Param[] = [user_id];
  const filter = filterConditions(dto, params);
  let cursor = "";

  if (dto.last_transaction_date !== undefined && dto.last_id !== undefined) {
    params.push(dto.last_transaction_date, dto.last_id);
    cursor = `AND (t.transaction_date, t.id) < ($${params.length - 1}, $${params.length})`;
  }

  // Fetch one extra row to know whether another page exists.
  params.push(dto.limit + 1);

  const result = await getPool().query(`
    ${TRANSACTION_SELECT}
    WHERE t.user_id = $1
      ${filter}
      ${cursor}
    ORDER BY t.transaction_date DESC, t.id DESC
    LIMIT $${params.length}`, params);

  const hasMore = result.rows.length > dto.limit;
  const rows = hasMore ? result.rows.slice(0, dto.limit) : result.rows;
  const lastRow = rows[rows.length - 1];
  const nextCursor = hasMore
    ? { last_id: lastRow.transaction_id, last_transaction_date: lastRow.transaction_date }
    : null;

  return { rows, nextCursor };
};

// What everything matching the filters adds up to, across all pages.
export const getTransactionSummary = async (
  user_id: string,
  filters: TransactionFilters
): Promise<TransactionSummary> => {
  const params: Param[] = [user_id];
  const filter = filterConditions(filters, params);

  const result = await getPool().query(`
    SELECT
      COUNT(*)::int AS count,
      COALESCE(SUM(t.amount) FILTER (WHERE c.category_type = 'INCOME'), 0) AS income,
      COALESCE(SUM(t.amount) FILTER (WHERE c.category_type = 'EXPENSE'), 0) AS expense,
      COALESCE(SUM(CASE WHEN t.is_withdrawal THEN -t.amount ELSE t.amount END)
        FILTER (WHERE c.category_type = 'SAVING'), 0) AS saving
    FROM transactions t
    LEFT JOIN categories c ON t.category_id = c.id
    LEFT JOIN fuel_logs f ON f.transaction_id = t.id
    LEFT JOIN maintenance_logs m ON m.transaction_id = t.id
    WHERE t.user_id = $1
      ${filter}`, params);

  const row = result.rows[0];
  return { count: row.count, income: Number(row.income), expense: Number(row.expense), saving: Number(row.saving) };
};

export const getUserTransactionById = async (user_id: string, id: number) => {
  const result = await getPool().query(`
    ${TRANSACTION_SELECT}
    WHERE t.user_id = $1
      AND t.id = $2`,
  [user_id, id]);

  return result.rows[0];
};

// CTE steps that save `fuel` for the transaction returned by the `saved` step,
// and write the previous fill's km. They run in the same statement as the
// transaction insert/update, so it all succeeds or fails together.
const fuelSteps = (user_id: string, fuel: FuelWrite, params: Param[], upsert: boolean): string[] => {
  const p = (value: Param) => {
    params.push(value);
    return `$${params.length}`;
  };

  const steps = [`
    fuel AS (
      INSERT INTO fuel_logs (transaction_id, vehicle_id, liters, is_full, trip_km)
      SELECT id, ${p(fuel.vehicle_id)}::bigint, ${p(fuel.liters)}::numeric, ${p(fuel.is_full)}::boolean, ${p(fuel.trip_km)}::numeric
      FROM saved
      ${upsert ? `ON CONFLICT (transaction_id) DO UPDATE SET
        vehicle_id = EXCLUDED.vehicle_id,
        liters = EXCLUDED.liters,
        is_full = EXCLUDED.is_full,
        trip_km = EXCLUDED.trip_km` : ""}
      RETURNING transaction_id
    )`];

  if (fuel.previous) {
    steps.push(`
    previous AS (
      UPDATE fuel_logs
        SET trip_km = ${p(fuel.previous.trip_km)}::numeric
        WHERE transaction_id = ${p(fuel.previous.transaction_id)}::bigint
          AND trip_km IS NULL
          AND EXISTS (SELECT 1 FROM saved)
          AND transaction_id IN (SELECT id FROM transactions WHERE user_id = ${p(user_id)})
      RETURNING transaction_id
    )`);
  }

  return steps;
};

// CTE step that saves the maintenance link for the transaction returned by the
// `saved` step, in the same statement as the transaction insert/update.
const maintenanceStep = (maintenance: MaintenanceWrite, params: Param[], upsert: boolean): string => {
  params.push(maintenance.vehicle_id, maintenance.odometer_km);
  const vehicle = `$${params.length - 1}`;
  const km = `$${params.length}`;
  return `
    maintenance AS (
      INSERT INTO maintenance_logs (transaction_id, vehicle_id, odometer_km)
      SELECT id, ${vehicle}::bigint, ${km}::numeric FROM saved
      ${upsert ? `ON CONFLICT (transaction_id) DO UPDATE SET
        vehicle_id = EXCLUDED.vehicle_id,
        odometer_km = EXCLUDED.odometer_km` : ""}
      RETURNING transaction_id
    )`;
};

export const addUserTransactions = async (
  user_id: string,
  dto: AddUserTransactionsDto,
  fuel: FuelWrite | null,
  saving: SavingWrite,
  maintenance: MaintenanceWrite | null
): Promise<{ id: string }> => {
  const params: Param[] = [
    dto.category_id,
    dto.description,
    dto.amount,
    dto.transaction_date,
    user_id,
    saving.account_id,
    saving.is_withdrawal,
  ];

  const steps = [`
    saved AS (
      INSERT INTO transactions
      (category_id, description, amount, transaction_date, user_id, saving_account_id, is_withdrawal)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    )`];
  if (fuel) steps.push(...fuelSteps(user_id, fuel, params, false));
  if (maintenance) steps.push(maintenanceStep(maintenance, params, false));

  const result = await getPool().query(`
    WITH ${steps.join(",")}
    SELECT id FROM saved`, params);

  return result.rows[0];
};

export const updateUserTransactions = async (
  user_id: string,
  dto: UpdateUserTransactionsDto,
  fuelChange: FuelChange,
  /** null keeps the saved link and direction. */
  saving: SavingWrite | null,
  maintenanceChange: MaintenanceChange
): Promise<{ id: string } | undefined> => {
  const fields: string[] = [];
  const params: Param[] = [];

  if (dto.category_id !== undefined) {
    params.push(dto.category_id);
    fields.push(`category_id = $${params.length}`);
  }

  if (dto.description !== undefined) {
    params.push(dto.description);
    fields.push(`description = $${params.length}`);
  }

  if (dto.amount !== undefined) {
    params.push(dto.amount);
    fields.push(`amount = $${params.length}`);
  }

  if (dto.transaction_date !== undefined) {
    params.push(dto.transaction_date);
    fields.push(`transaction_date = $${params.length}`);
  }

  if (saving !== null) {
    params.push(saving.account_id);
    fields.push(`saving_account_id = $${params.length}`);
    params.push(saving.is_withdrawal);
    fields.push(`is_withdrawal = $${params.length}`);
  }

  fields.push(`updated_at = NOW()`);
  params.push(dto.id, user_id);

  const steps = [`
    saved AS (
      UPDATE transactions
        SET ${fields.join(", ")}
        WHERE id = $${params.length - 1} AND user_id = $${params.length}
      RETURNING id
    )`];

  if (fuelChange.type === "upsert") {
    steps.push(...fuelSteps(user_id, fuelChange.fuel, params, true));
  } else if (fuelChange.type === "delete") {
    steps.push(`
    fuel AS (
      DELETE FROM fuel_logs WHERE transaction_id IN (SELECT id FROM saved)
      RETURNING transaction_id
    )`);
  }

  if (maintenanceChange.type === "upsert") {
    steps.push(maintenanceStep(maintenanceChange.maintenance, params, true));
  } else if (maintenanceChange.type === "delete") {
    steps.push(`
    maintenance AS (
      DELETE FROM maintenance_logs WHERE transaction_id IN (SELECT id FROM saved)
      RETURNING transaction_id
    )`);
  }

  const result = await getPool().query(`
    WITH ${steps.join(",")}
    SELECT id FROM saved`, params);

  return result.rows[0];
};

export const deleteUserTransactions = async (user_id: string, id: number) => {
  const result = await getPool().query(`
    DELETE FROM transactions
    WHERE user_id = $1
    AND id = $2
    RETURNING id AS transaction_id`,
  [user_id, id]);

  return result.rows[0];
};
