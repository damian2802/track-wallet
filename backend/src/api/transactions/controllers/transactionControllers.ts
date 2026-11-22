// backend\src\api\transactions\controllers\transactionControllers.ts
import { Request, Response } from "express";
import * as service from "../services/transactionServices.js";
import { HttpError, errorMessage } from "../../../utils/httpError.js";
import {
  AddUserTransactionsDto,
  GetUserTransactionsDto,
  TransactionFilters,
  UpdateUserTransactionsDto,
} from "@project/shared-types/transactions";
import { FuelPayload, MaintenancePayload, ODOMETER_KM_MAX, TRIP_KM_MAX } from "@project/shared-types/vehicles";
import { SavingPayload } from "@project/shared-types/savingAccounts";
import { CATEGORY_TYPES, CategoryType } from "@project/shared-types/categories";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// transactions.amount is NUMERIC(12,2): at most 10 digits before the decimal point.
const MAX_AMOUNT = 9_999_999_999.99;

const isPositiveInt = (n: number) => Number.isInteger(n) && n > 0;
const isPositiveNumber = (n: number) => Number.isFinite(n) && n > 0;
const isValidAmount = (n: number) => isPositiveNumber(n) && n <= MAX_AMOUNT;
const AMOUNT_MESSAGE = "Amount must be a positive number up to 9,999,999,999.99";
const isValidDate = (s: unknown) => typeof s === "string" && !Number.isNaN(Date.parse(s));

// True when n has at most `decimals` decimal places (tolerates float noise like 25.501 * 1000).
const hasMaxDecimals = (n: number, decimals: number) => {
  const scaled = n * 10 ** decimals;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
};

// fuel_logs.liters is NUMERIC(6,3); trip_km is NUMERIC(7,1).
const MAX_LITERS = 999.999;
const isValidLiters = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v > 0 && v <= MAX_LITERS && hasMaxDecimals(v, 3);
const isValidKm = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= TRIP_KM_MAX && hasMaxDecimals(v, 1);

const LITERS_MESSAGE = "Liters must be a positive number with at most 3 decimals";
const KM_MESSAGE = `Km must be 0 to ${TRIP_KM_MAX} with at most 1 decimal`;
const PREVIOUS_KM_MESSAGE = `Km on the last fill must be 0 to ${TRIP_KM_MAX} with at most 1 decimal`;

// Validates the optional `fuel` object and builds a FuelPayload field by field.
const parseFuel = (raw: unknown): { value: FuelPayload | undefined } | { error: string } => {
  if (raw === undefined) return { value: undefined };
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { error: "Invalid fuel details" };

  const { vehicle_id, liters, is_full, trip_km, previous_trip_km } = raw as Record<string, unknown>;

  if (typeof vehicle_id !== "number" || !isPositiveInt(vehicle_id)) return { error: "Invalid car" };
  if (!isValidLiters(liters)) return { error: LITERS_MESSAGE };
  if (typeof is_full !== "boolean") return { error: "is_full must be true or false" };
  if (trip_km !== undefined && trip_km !== null && !isValidKm(trip_km)) return { error: KM_MESSAGE };
  if (previous_trip_km !== undefined && !isValidKm(previous_trip_km)) return { error: PREVIOUS_KM_MESSAGE };

  return {
    value: {
      vehicle_id,
      liters,
      is_full,
      trip_km: trip_km as number | null | undefined,
      previous_trip_km: previous_trip_km as number | undefined,
    },
  };
};

// Validates the optional `saving` object and builds a SavingPayload field by field.
const ODOMETER_MESSAGE = `Odometer must be 0 to ${ODOMETER_KM_MAX} km with at most 1 decimal`;

// Validates the optional `maintenance` object and builds a MaintenancePayload field by field.
const parseMaintenance = (raw: unknown): { value: MaintenancePayload | undefined } | { error: string } => {
  if (raw === undefined) return { value: undefined };
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { error: "Invalid maintenance details" };

  const { vehicle_id, odometer_km } = raw as Record<string, unknown>;
  if (typeof vehicle_id !== "number" || !isPositiveInt(vehicle_id)) return { error: "Invalid car" };
  if (
    odometer_km !== undefined &&
    odometer_km !== null &&
    (typeof odometer_km !== "number" ||
      !Number.isFinite(odometer_km) ||
      odometer_km < 0 ||
      odometer_km > ODOMETER_KM_MAX ||
      !hasMaxDecimals(odometer_km, 1))
  ) {
    return { error: ODOMETER_MESSAGE };
  }

  return { value: { vehicle_id, odometer_km: odometer_km as number | null | undefined } };
};

const parseSaving = (raw: unknown): { value: SavingPayload | undefined } | { error: string } => {
  if (raw === undefined) return { value: undefined };
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { error: "Invalid account details" };

  const { account_id, is_withdrawal } = raw as Record<string, unknown>;

  if (account_id !== null && (typeof account_id !== "number" || !isPositiveInt(account_id))) {
    return { error: "Invalid account" };
  }
  if (typeof is_withdrawal !== "boolean") return { error: "is_withdrawal must be true or false" };
  if (is_withdrawal && account_id === null) return { error: "Pick the account the money came out of" };

  return { value: { account_id, is_withdrawal } };
};

const sendError = (res: Response, err: unknown, fn: string, message: string) => {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error(`${fn}: ${errorMessage(err)}`);
  return res.status(500).json({ message });
};

const SEARCH_MAX_LENGTH = 100;
const MAX_FILTER_CATEGORIES = 50;

// A real calendar day written as YYYY-MM-DD.
const isDay = (v: unknown): v is string => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v;
};

const parseAmountFilter = (v: unknown): number | null => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= MAX_AMOUNT && hasMaxDecimals(n, 2) ? n : null;
};

/**
 * The list filters from the query string (all optional). saving_account_id is
 * parsed with the cursor fields above, as before.
 */
const parseFilters = (query: Request["query"]): { value: TransactionFilters } | { error: string } => {
  const { q, type, category_ids, from, to, min_amount, max_amount, recurring, vehicle_id } = query;
  const value: TransactionFilters = {};

  if (q !== undefined) {
    if (typeof q !== "string" || q.trim().length > SEARCH_MAX_LENGTH) {
      return { error: `Search must be at most ${SEARCH_MAX_LENGTH} characters` };
    }
    // An empty search means no search.
    if (q.trim() !== "") value.q = q.trim();
  }
  if (type !== undefined) {
    if (typeof type !== "string" || !(CATEGORY_TYPES as readonly string[]).includes(type)) {
      return { error: "Type must be INCOME, EXPENSE or SAVING" };
    }
    value.type = type as CategoryType;
  }
  if (category_ids !== undefined) {
    const ids = typeof category_ids === "string" ? category_ids.split(",").map((id) => Number(id.trim())) : [];
    if (ids.length === 0 || ids.length > MAX_FILTER_CATEGORIES || !ids.every(isPositiveInt)) {
      return { error: "category_ids must be a comma-separated list of category ids" };
    }
    value.category_ids = ids;
  }
  if (from !== undefined) {
    if (!isDay(from)) return { error: "from must be a date (YYYY-MM-DD)" };
    value.from = from;
  }
  if (to !== undefined) {
    if (!isDay(to)) return { error: "to must be a date (YYYY-MM-DD)" };
    value.to = to;
  }
  if (value.from !== undefined && value.to !== undefined && value.to < value.from) {
    return { error: "to can't be before from" };
  }
  if (min_amount !== undefined) {
    const n = parseAmountFilter(min_amount);
    if (n === null) return { error: "min_amount must be 0 or more with at most 2 decimals" };
    value.min_amount = n;
  }
  if (max_amount !== undefined) {
    const n = parseAmountFilter(max_amount);
    if (n === null) return { error: "max_amount must be 0 or more with at most 2 decimals" };
    value.max_amount = n;
  }
  if (value.min_amount !== undefined && value.max_amount !== undefined && value.max_amount < value.min_amount) {
    return { error: "max_amount can't be below min_amount" };
  }
  if (recurring !== undefined) {
    if (recurring !== "true" && recurring !== "false") return { error: "recurring must be true or false" };
    value.recurring = recurring === "true";
  }
  if (vehicle_id !== undefined) {
    const id = Number(vehicle_id);
    if (!isPositiveInt(id)) return { error: "Invalid vehicle_id" };
    value.vehicle_id = id;
  }

  return { value };
};

export const getUserTransactions = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const { limit: rawLimit, last_id: rawLastId, last_transaction_date, saving_account_id: rawAccountId } = req.query;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  const limit = rawLimit === undefined ? DEFAULT_LIMIT : Number(rawLimit);
  if (!isPositiveInt(limit)) {
    return res.status(400).json({ message: "Invalid limit" });
  }

  const saving_account_id = rawAccountId === undefined ? undefined : Number(rawAccountId);
  if (saving_account_id !== undefined && !isPositiveInt(saving_account_id)) {
    return res.status(400).json({ message: "Invalid saving_account_id" });
  }

  if ((rawLastId === undefined) !== (last_transaction_date === undefined)) {
    return res.status(400).json({ message: "last_id and last_transaction_date must be sent together" });
  }

  const last_id = rawLastId === undefined ? undefined : Number(rawLastId);
  if (last_id !== undefined && !isPositiveInt(last_id)) {
    return res.status(400).json({ message: "Invalid last_id" });
  }
  if (last_transaction_date !== undefined && !isValidDate(last_transaction_date)) {
    return res.status(400).json({ message: "Invalid last_transaction_date" });
  }

  const filters = parseFilters(req.query);
  if ("error" in filters) {
    return res.status(400).json({ message: filters.error });
  }

  const dto: GetUserTransactionsDto = {
    ...filters.value,
    last_id,
    last_transaction_date: last_transaction_date as string | undefined,
    limit: Math.min(limit, MAX_LIMIT),
    saving_account_id,
  };

  try {
    const result = await service.getUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getUserTransactions", "Failed to get transactions");
  }
};


export const addUserTransactions = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const { category_id, description, amount, transaction_date, fuel, saving, maintenance } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(Number(category_id))) {
    return res.status(400).json({ message: "Invalid category" });
  }
  if (typeof description !== "string") {
    return res.status(400).json({ message: "Invalid description" });
  }
  if (!isValidAmount(Number(amount))) {
    return res.status(400).json({ message: AMOUNT_MESSAGE });
  }
  if (!isValidDate(transaction_date)) {
    return res.status(400).json({ message: "Invalid transaction date" });
  }

  const parsedFuel = parseFuel(fuel);
  if ("error" in parsedFuel) {
    return res.status(400).json({ message: parsedFuel.error });
  }
  const parsedSaving = parseSaving(saving);
  const parsedMaintenance = parseMaintenance(maintenance);
  if ("error" in parsedMaintenance) {
    return res.status(400).json({ message: parsedMaintenance.error });
  }
  if ("error" in parsedSaving) {
    return res.status(400).json({ message: parsedSaving.error });
  }

  const dto: AddUserTransactionsDto = {
    category_id: Number(category_id),
    description,
    amount: Number(amount),
    transaction_date,
    fuel: parsedFuel.value,
    maintenance: parsedMaintenance.value,
    saving: parsedSaving.value,
  };

  try {
    const result = await service.addUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addUserTransactions", "Failed to add transaction");
  }
};

export const updateUserTransactions = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const { category_id, description, amount, transaction_date, fuel, saving, maintenance } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid transaction id" });
  }
  if (category_id !== undefined && !isPositiveInt(Number(category_id))) {
    return res.status(400).json({ message: "Invalid category" });
  }
  if (description !== undefined && typeof description !== "string") {
    return res.status(400).json({ message: "Invalid description" });
  }
  if (amount !== undefined && !isValidAmount(Number(amount))) {
    return res.status(400).json({ message: AMOUNT_MESSAGE });
  }
  if (transaction_date !== undefined && !isValidDate(transaction_date)) {
    return res.status(400).json({ message: "Invalid transaction date" });
  }
  const parsedFuel = parseFuel(fuel);
  if ("error" in parsedFuel) {
    return res.status(400).json({ message: parsedFuel.error });
  }
  const parsedSaving = parseSaving(saving);
  const parsedMaintenance = parseMaintenance(maintenance);
  if ("error" in parsedMaintenance) {
    return res.status(400).json({ message: parsedMaintenance.error });
  }
  if ("error" in parsedSaving) {
    return res.status(400).json({ message: parsedSaving.error });
  }
  if ([category_id, description, amount, transaction_date, fuel, saving, maintenance].every((v) => v === undefined)) {
    return res.status(400).json({ message: "Nothing to update" });
  }

  const dto: UpdateUserTransactionsDto = {
    id,
    category_id: category_id === undefined ? undefined : Number(category_id),
    description,
    amount: amount === undefined ? undefined : Number(amount),
    transaction_date,
    fuel: parsedFuel.value,
    maintenance: parsedMaintenance.value,
    saving: parsedSaving.value,
  };

  try {
    const result = await service.updateUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateUserTransactions", "Failed to update transaction");
  }
};

export const deleteUserTransactions = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid transaction id" });
  }

  try {
    const result = await service.deleteUserTransactions(user_id, id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteUserTransactions", "Failed to delete transaction");
  }
};
