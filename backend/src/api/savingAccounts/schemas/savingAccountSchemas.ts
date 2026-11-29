// backend\src\api\savingAccounts\schemas\savingAccountSchemas.ts
import { z } from "zod";
import { MONEY_MAX, MONEY_MAX_LABEL } from "@project/shared-types/common";
import { SAVING_ACCOUNT_NAME_MAX_LENGTH, SAVING_ACCOUNT_TYPES } from "@project/shared-types/savingAccounts";
import {
  day,
  hasAnyField,
  id,
  inRange,
  number,
  pageLimit,
  sentTogether,
  trimmedName,
} from "../../../utils/validation.js";

const NAME_MESSAGE = `Account name must be 1 to ${SAVING_ACCOUNT_NAME_MAX_LENGTH} characters`;
const VALUE_MESSAGE = `Value must be 0 to ${MONEY_MAX_LABEL} with at most 2 decimals`;

// Today in UTC as YYYY-MM-DD, plus a day of slack for time zones ahead of UTC (Malaysia is UTC+8).
const latestAllowedDay = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const accountName = trimmedName("Invalid account name", NAME_MESSAGE, SAVING_ACCOUNT_NAME_MAX_LENGTH);
const accountType = z.enum(SAVING_ACCOUNT_TYPES, "Invalid account type");

export const accountIdSchema = id("Invalid account id");
export const valuationIdSchema = id("Invalid value id");

export const addSavingAccountSchema = z.object({
  name: accountName,
  account_type: accountType,
});

export const updateSavingAccountSchema = z
  .object({
    name: accountName.optional(),
    account_type: accountType.optional(),
    archived: z.boolean("archived must be true or false").optional(),
  })
  .refine(hasAnyField, "Nothing to update");

export const valuationsQuerySchema = z
  .object({
    limit: pageLimit(),
    last_id: id("Invalid last_id").optional(),
    last_valuation_date: day("Invalid last_valuation_date").optional(),
  })
  .refine(
    (q) => sentTogether(q.last_id, q.last_valuation_date),
    "last_id and last_valuation_date must be sent together",
  );

export const addValuationSchema = z.object({
  valuation_date: day("Invalid date, use YYYY-MM-DD").refine(
    (d) => d <= latestAllowedDay(),
    "The date can't be in the future",
  ),
  value: number(VALUE_MESSAGE, inRange(0, MONEY_MAX, 2)),
});
