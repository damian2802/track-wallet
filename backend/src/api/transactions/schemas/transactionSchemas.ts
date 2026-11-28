// backend\src\api\transactions\schemas\transactionSchemas.ts
import { z } from "zod";
import { ODOMETER_KM_MAX, TRIP_KM_MAX } from "@project/shared-types/vehicles";
import { CATEGORY_TYPES } from "@project/shared-types/categories";
import {
  dateString,
  day,
  hasAnyField,
  id,
  inRange,
  isPositiveInt,
  number,
  numeric,
  pageLimit,
  queryBoolean,
  sentTogether,
} from "../../../utils/validation.js";

// transactions.amount is NUMERIC(12,2): at most 10 digits before the decimal point.
const MAX_AMOUNT = 9_999_999_999.99;
// fuel_logs.liters is NUMERIC(6,3); trip_km is NUMERIC(7,1).
const MAX_LITERS = 999.999;
const SEARCH_MAX_LENGTH = 100;
const MAX_FILTER_CATEGORIES = 50;

const AMOUNT_MESSAGE = "Amount must be a positive number up to 9,999,999,999.99";
const LITERS_MESSAGE = "Liters must be a positive number with at most 3 decimals";
const KM_MESSAGE = `Km must be 0 to ${TRIP_KM_MAX} with at most 1 decimal`;
const PREVIOUS_KM_MESSAGE = `Km on the last fill must be 0 to ${TRIP_KM_MAX} with at most 1 decimal`;
const ODOMETER_MESSAGE = `Odometer must be 0 to ${ODOMETER_KM_MAX} km with at most 1 decimal`;

// ---- Body (create / update) ----

const categoryId = id("Invalid category");
const description = z.string("Invalid description");
const amount = numeric(AMOUNT_MESSAGE, (n) => n > 0 && n <= MAX_AMOUNT);
const transactionDate = dateString("Invalid transaction date");
const carId = number("Invalid car", isPositiveInt);

const fuel = z.object(
  {
    vehicle_id: carId,
    liters: number(LITERS_MESSAGE, (n) => n > 0 && inRange(0, MAX_LITERS, 3)(n)),
    is_full: z.boolean("is_full must be true or false"),
    trip_km: number(KM_MESSAGE, inRange(0, TRIP_KM_MAX, 1)).nullish(),
    previous_trip_km: number(PREVIOUS_KM_MESSAGE, inRange(0, TRIP_KM_MAX, 1)).optional(),
  },
  "Invalid fuel details",
);

const maintenance = z.object(
  {
    vehicle_id: carId,
    odometer_km: number(ODOMETER_MESSAGE, inRange(0, ODOMETER_KM_MAX, 1)).nullish(),
  },
  "Invalid maintenance details",
);

const saving = z
  .object(
    {
      account_id: number("Invalid account", isPositiveInt).nullable(),
      is_withdrawal: z.boolean("is_withdrawal must be true or false"),
    },
    "Invalid account details",
  )
  .refine((s) => !(s.is_withdrawal && s.account_id === null), "Pick the account the money came out of");

export const transactionIdSchema = id("Invalid transaction id");

export const addTransactionSchema = z.object({
  category_id: categoryId,
  description,
  amount,
  transaction_date: transactionDate,
  fuel: fuel.optional(),
  maintenance: maintenance.optional(),
  saving: saving.optional(),
});

export const updateTransactionSchema = z
  .object({
    category_id: categoryId.optional(),
    description: description.optional(),
    amount: amount.optional(),
    transaction_date: transactionDate.optional(),
    fuel: fuel.optional(),
    maintenance: maintenance.optional(),
    saving: saving.optional(),
  })
  .refine(hasAnyField, "Nothing to update");

// ---- Query string of the list ----

const amountFilter = (message: string) => numeric(message, inRange(0, MAX_AMOUNT, 2)).optional();

export const listQuerySchema = z
  .object({
    // Cursor and page size.
    limit: pageLimit(),
    saving_account_id: id("Invalid saving_account_id").optional(),
    last_id: id("Invalid last_id").optional(),
    last_transaction_date: dateString("Invalid last_transaction_date").optional(),

    // Filters. An empty search means no search.
    q: z
      .string(`Search must be at most ${SEARCH_MAX_LENGTH} characters`)
      .trim()
      .max(SEARCH_MAX_LENGTH, `Search must be at most ${SEARCH_MAX_LENGTH} characters`)
      .transform((q) => (q === "" ? undefined : q))
      .optional(),
    type: z.enum(CATEGORY_TYPES, "Type must be INCOME, EXPENSE or SAVING").optional(),
    category_ids: z
      .string("category_ids must be a comma-separated list of category ids")
      .transform((s) => s.split(",").map((part) => Number(part.trim())))
      .refine(
        (ids) => ids.length <= MAX_FILTER_CATEGORIES && ids.every(isPositiveInt),
        "category_ids must be a comma-separated list of category ids",
      )
      .optional(),
    from: day("from must be a date (YYYY-MM-DD)").optional(),
    to: day("to must be a date (YYYY-MM-DD)").optional(),
    min_amount: amountFilter("min_amount must be 0 or more with at most 2 decimals"),
    max_amount: amountFilter("max_amount must be 0 or more with at most 2 decimals"),
    recurring: queryBoolean("recurring must be true or false").optional(),
    vehicle_id: id("Invalid vehicle_id").optional(),
  })
  .refine(
    (q) => sentTogether(q.last_id, q.last_transaction_date),
    "last_id and last_transaction_date must be sent together",
  )
  .refine((q) => q.from === undefined || q.to === undefined || q.to >= q.from, "to can't be before from")
  .refine(
    (q) => q.min_amount === undefined || q.max_amount === undefined || q.max_amount >= q.min_amount,
    "max_amount can't be below min_amount",
  );
