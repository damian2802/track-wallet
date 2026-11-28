// backend\src\api\recurring\schemas\recurringSchemas.ts
import { z } from "zod";
import {
  RECURRING_DESCRIPTION_MAX_LENGTH,
  RECURRING_FREQUENCIES,
  RECURRING_MAX_PAYMENTS,
} from "@project/shared-types/recurring";
import { hasAnyField, id, inRange, number, numeric, trimmedName } from "../../../utils/validation.js";

// recurring_transactions.amount is NUMERIC(12,2).
const MAX_AMOUNT = 9_999_999_999.99;
const DEFAULT_UPCOMING_DAYS = 7;
const MAX_UPCOMING_DAYS = 31;

const AMOUNT_MESSAGE = "Amount must be more than 0 and up to 9,999,999,999.99, with at most 2 decimals";
const DESCRIPTION_MESSAGE = `Description must be 1 to ${RECURRING_DESCRIPTION_MAX_LENGTH} characters`;
const MONTH_ON_MONTHLY = "Only yearly items have a month";

// A month written as YYYY-MM (years 2000-2999).
const MONTH_PATTERN = /^2\d{3}-(0[1-9]|1[0-2])$/;
const isWholeBetween = (min: number, max: number) => (n: number) => Number.isInteger(n) && n >= min && n <= max;

// Ids may arrive as numbers or as strings (clients get BIGINT ids as strings).
const categoryId = id("Invalid category");
const description = trimmedName("Invalid description", DESCRIPTION_MESSAGE, RECURRING_DESCRIPTION_MAX_LENGTH);
const amount = numeric(AMOUNT_MESSAGE, (n) => n > 0 && inRange(0, MAX_AMOUNT, 2)(n));
const frequency = z.enum(RECURRING_FREQUENCIES, "Frequency must be MONTHLY or YEARLY");
const DAY_MESSAGE = "Day must be a whole number from 1 to 31";
const MONTH_MESSAGE = "Month must be a whole number from 1 to 12";
const dayOfMonth = number(DAY_MESSAGE, isWholeBetween(1, 31));
// null for a monthly item.
const monthOfYear = number(MONTH_MESSAGE, isWholeBetween(1, 12)).nullable();
const startMonth = z.string("Start month must be YYYY-MM").regex(MONTH_PATTERN, "Start month must be YYYY-MM");
// null means no end.
const endMonth = z.string("End month must be YYYY-MM").regex(MONTH_PATTERN, "End month must be YYYY-MM").nullable();
// null means not linked to a saving account.
const savingAccountId = id("Invalid saving account").nullable();

// A monthly item can't have a month_of_year.
const noMonthOnMonthly = (b: { frequency?: string; month_of_year?: number | null }) =>
  !(b.frequency === "MONTHLY" && b.month_of_year !== undefined && b.month_of_year !== null);

export const recurringIdSchema = id("Invalid recurring item id");

export const upcomingQuerySchema = z.object({
  days: numeric(`days must be a whole number from 1 to ${MAX_UPCOMING_DAYS}`, isWholeBetween(1, MAX_UPCOMING_DAYS))
    .default(DEFAULT_UPCOMING_DAYS),
});

export const addRecurringSchema = z
  .object({
    category_id: categoryId,
    description,
    amount,
    frequency,
    day_of_month: dayOfMonth,
    month_of_year: monthOfYear.default(null),
    start_month: startMonth,
    end_month: endMonth.default(null),
    saving_account_id: savingAccountId.default(null),
  })
  .refine(noMonthOnMonthly, MONTH_ON_MONTHLY);

// The query string of GET /preview: the schedule fields as strings. Leaving out
// month_of_year / end_month means null; payments (ends after N) can't come with end_month.
export const previewQuerySchema = z
  .object({
    id: recurringIdSchema.optional(),
    frequency,
    day_of_month: numeric(DAY_MESSAGE, isWholeBetween(1, 31)),
    month_of_year: numeric(MONTH_MESSAGE, isWholeBetween(1, 12)).nullable().default(null),
    start_month: startMonth,
    end_month: endMonth.default(null),
    payments: numeric(
      `Number of payments must be 1 to ${RECURRING_MAX_PAYMENTS}`,
      isWholeBetween(1, RECURRING_MAX_PAYMENTS),
    ).optional(),
  })
  .refine(noMonthOnMonthly, MONTH_ON_MONTHLY)
  .refine((q) => q.payments === undefined || q.end_month === null, "Send either end_month or payments, not both");

export const updateRecurringSchema = z
  .object({
    category_id: categoryId.optional(),
    description: description.optional(),
    amount: amount.optional(),
    frequency: frequency.optional(),
    day_of_month: dayOfMonth.optional(),
    month_of_year: monthOfYear.optional(),
    start_month: startMonth.optional(),
    end_month: endMonth.optional(),
    saving_account_id: savingAccountId.optional(),
    active: z.boolean("active must be true or false").optional(),
  })
  .refine(hasAnyField, "Nothing to update")
  .refine(noMonthOnMonthly, MONTH_ON_MONTHLY);
