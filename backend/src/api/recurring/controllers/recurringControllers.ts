// backend\src\api\recurring\controllers\recurringControllers.ts
import { Request, Response } from "express";
import * as service from "../services/recurringServices.js";
import { HttpError, errorMessage } from "../../../utils/httpError.js";
import {
  AddRecurringDto,
  GetUpcomingRecurringDto,
  RECURRING_DESCRIPTION_MAX_LENGTH,
  RECURRING_FREQUENCIES,
  RecurringFrequency,
  UpdateRecurringDto,
} from "@project/shared-types/recurring";

// recurring_transactions.amount is NUMERIC(12,2).
const MAX_AMOUNT = 9_999_999_999.99;
const DEFAULT_UPCOMING_DAYS = 7;
const MAX_UPCOMING_DAYS = 31;

const AMOUNT_MESSAGE = "Amount must be more than 0 and up to 9,999,999,999.99, with at most 2 decimals";
const DESCRIPTION_MESSAGE = `Description must be 1 to ${RECURRING_DESCRIPTION_MAX_LENGTH} characters`;

type Parsed<T> = { value: T } | { error: string };

// Ids may arrive as numbers or as strings (clients get BIGINT ids as strings).
const toNumber = (v: unknown): number =>
  typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;

const isPositiveInt = (n: number) => Number.isInteger(n) && n > 0;

// True when n has at most `decimals` decimal places (tolerates float noise).
const hasMaxDecimals = (n: number, decimals: number) => {
  const scaled = n * 10 ** decimals;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
};

// A month written as YYYY-MM (years 2000-2999).
const isMonth = (v: unknown): v is string => typeof v === "string" && /^2\d{3}-(0[1-9]|1[0-2])$/.test(v);

// A whole number in [min, max], sent as a number.
const isIntBetween = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

const isFrequency = (v: unknown): v is RecurringFrequency =>
  typeof v === "string" && (RECURRING_FREQUENCIES as readonly string[]).includes(v);

const parseCategoryId = (v: unknown): Parsed<number> => {
  const n = toNumber(v);
  return isPositiveInt(n) ? { value: n } : { error: "Invalid category" };
};

const parseDescription = (v: unknown): Parsed<string> => {
  if (typeof v !== "string") return { error: "Invalid description" };
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > RECURRING_DESCRIPTION_MAX_LENGTH) return { error: DESCRIPTION_MESSAGE };
  return { value: trimmed };
};

const parseAmount = (v: unknown): Parsed<number> => {
  const n = typeof v === "boolean" ? NaN : toNumber(v);
  if (!Number.isFinite(n) || n <= 0 || n > MAX_AMOUNT || !hasMaxDecimals(n, 2)) return { error: AMOUNT_MESSAGE };
  return { value: n };
};

const parseFrequency = (v: unknown): Parsed<RecurringFrequency> =>
  isFrequency(v) ? { value: v } : { error: "Frequency must be MONTHLY or YEARLY" };

const parseDayOfMonth = (v: unknown): Parsed<number> =>
  isIntBetween(v, 1, 31) ? { value: v } : { error: "Day must be a whole number from 1 to 31" };

// null for a monthly item.
const parseMonthOfYear = (v: unknown): Parsed<number | null> => {
  if (v === null) return { value: null };
  return isIntBetween(v, 1, 12) ? { value: v } : { error: "Month must be a whole number from 1 to 12" };
};

const parseStartMonth = (v: unknown): Parsed<string> =>
  isMonth(v) ? { value: v } : { error: "Start month must be YYYY-MM" };

// null (or, on create, leaving it out) means no end.
const parseEndMonth = (v: unknown): Parsed<string | null> => {
  if (v === null) return { value: null };
  return isMonth(v) ? { value: v } : { error: "End month must be YYYY-MM" };
};

const MONTH_ON_MONTHLY = "Only yearly items have a month";

// null means not linked to a saving account.
const parseAccountId = (v: unknown): Parsed<number | null> => {
  if (v === null) return { value: null };
  const n = toNumber(v);
  return isPositiveInt(n) ? { value: n } : { error: "Invalid saving account" };
};

const sendError = (res: Response, err: unknown, fn: string, message: string) => {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error(`${fn}: ${errorMessage(err)}`);
  return res.status(500).json({ message });
};

export const getRecurring = async (req: Request, res: Response) => {
  const user_id = req.user?.id;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const result = await service.getRecurring(user_id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getRecurring", "Failed to get recurring items");
  }
};

export const getUpcomingRecurring = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const { days } = req.query;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  let parsedDays = DEFAULT_UPCOMING_DAYS;
  if (days !== undefined) {
    parsedDays = toNumber(days);
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > MAX_UPCOMING_DAYS) {
      return res.status(400).json({ message: `days must be a whole number from 1 to ${MAX_UPCOMING_DAYS}` });
    }
  }

  const dto: GetUpcomingRecurringDto = { days: parsedDays };

  try {
    const result = await service.getUpcomingRecurring(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getUpcomingRecurring", "Failed to get upcoming recurring items");
  }
};

export const addRecurring = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const {
    category_id,
    description,
    amount,
    frequency,
    day_of_month,
    month_of_year,
    start_month,
    end_month,
    saving_account_id,
  } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  const parsedCategory = parseCategoryId(category_id);
  if ("error" in parsedCategory) return res.status(400).json({ message: parsedCategory.error });
  const parsedDescription = parseDescription(description);
  if ("error" in parsedDescription) return res.status(400).json({ message: parsedDescription.error });
  const parsedAmount = parseAmount(amount);
  if ("error" in parsedAmount) return res.status(400).json({ message: parsedAmount.error });
  const parsedFrequency = parseFrequency(frequency);
  if ("error" in parsedFrequency) return res.status(400).json({ message: parsedFrequency.error });
  const parsedDay = parseDayOfMonth(day_of_month);
  if ("error" in parsedDay) return res.status(400).json({ message: parsedDay.error });
  const parsedMonth = month_of_year === undefined ? { value: null } : parseMonthOfYear(month_of_year);
  if ("error" in parsedMonth) return res.status(400).json({ message: parsedMonth.error });
  if (parsedFrequency.value === "MONTHLY" && parsedMonth.value !== null) {
    return res.status(400).json({ message: MONTH_ON_MONTHLY });
  }
  const parsedStart = parseStartMonth(start_month);
  if ("error" in parsedStart) return res.status(400).json({ message: parsedStart.error });
  const parsedEnd = end_month === undefined ? { value: null } : parseEndMonth(end_month);
  if ("error" in parsedEnd) return res.status(400).json({ message: parsedEnd.error });
  const parsedAccount = saving_account_id === undefined ? { value: null } : parseAccountId(saving_account_id);
  if ("error" in parsedAccount) return res.status(400).json({ message: parsedAccount.error });

  const dto: AddRecurringDto = {
    category_id: parsedCategory.value,
    description: parsedDescription.value,
    amount: parsedAmount.value,
    frequency: parsedFrequency.value,
    day_of_month: parsedDay.value,
    month_of_year: parsedMonth.value,
    start_month: parsedStart.value,
    end_month: parsedEnd.value,
    saving_account_id: parsedAccount.value,
  };

  try {
    const result = await service.addRecurring(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addRecurring", "Failed to add recurring item");
  }
};

export const updateRecurring = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const body = req.body ?? {};
  const {
    category_id,
    description,
    amount,
    frequency,
    day_of_month,
    month_of_year,
    start_month,
    end_month,
    saving_account_id,
    active,
  } = body;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid recurring item id" });
  }
  if (
    [
      category_id,
      description,
      amount,
      frequency,
      day_of_month,
      month_of_year,
      start_month,
      end_month,
      saving_account_id,
      active,
    ].every((v) => v === undefined)
  ) {
    return res.status(400).json({ message: "Nothing to update" });
  }

  const dto: UpdateRecurringDto = { id };

  if (category_id !== undefined) {
    const parsed = parseCategoryId(category_id);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.category_id = parsed.value;
  }
  if (description !== undefined) {
    const parsed = parseDescription(description);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.description = parsed.value;
  }
  if (amount !== undefined) {
    const parsed = parseAmount(amount);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.amount = parsed.value;
  }
  if (frequency !== undefined) {
    const parsed = parseFrequency(frequency);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.frequency = parsed.value;
  }
  if (day_of_month !== undefined) {
    const parsed = parseDayOfMonth(day_of_month);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.day_of_month = parsed.value;
  }
  if (month_of_year !== undefined) {
    const parsed = parseMonthOfYear(month_of_year);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    if (dto.frequency === "MONTHLY" && parsed.value !== null) {
      return res.status(400).json({ message: MONTH_ON_MONTHLY });
    }
    dto.month_of_year = parsed.value;
  }
  if (start_month !== undefined) {
    const parsed = parseStartMonth(start_month);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.start_month = parsed.value;
  }
  if (end_month !== undefined) {
    const parsed = parseEndMonth(end_month);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.end_month = parsed.value;
  }
  if (saving_account_id !== undefined) {
    const parsed = parseAccountId(saving_account_id);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.saving_account_id = parsed.value;
  }
  if (active !== undefined) {
    if (typeof active !== "boolean") return res.status(400).json({ message: "active must be true or false" });
    dto.active = active;
  }

  try {
    const result = await service.updateRecurring(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateRecurring", "Failed to update recurring item");
  }
};

export const deleteRecurring = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid recurring item id" });
  }

  try {
    const result = await service.deleteRecurring(user_id, id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteRecurring", "Failed to delete recurring item");
  }
};
