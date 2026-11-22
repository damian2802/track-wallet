import { Request, Response } from "express";
import * as service from "../services/savingAccountServices.js";
import { HttpError, errorMessage } from "../../../utils/httpError.js";
import {
  AddAccountValuationDto,
  AddSavingAccountDto,
  GetAccountValuationsDto,
  SAVING_ACCOUNT_NAME_MAX_LENGTH,
  SAVING_ACCOUNT_TYPES,
  SavingAccountType,
  UpdateSavingAccountDto,
} from "@project/shared-types/savingAccounts";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// account_valuations.value is NUMERIC(12,2).
const MAX_VALUE = 9_999_999_999.99;

const isPositiveInt = (n: number) => Number.isInteger(n) && n > 0;
const isAccountType = (v: unknown): v is SavingAccountType =>
  typeof v === "string" && (SAVING_ACCOUNT_TYPES as readonly string[]).includes(v);

// A real calendar day written as YYYY-MM-DD.
const isDay = (v: unknown): v is string => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v;
};

// Today in UTC as YYYY-MM-DD, plus a day of slack for time zones ahead of UTC (Malaysia is UTC+8).
const latestAllowedDay = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

// True when n has at most `decimals` decimal places (tolerates float noise).
const hasMaxDecimals = (n: number, decimals: number) => {
  const scaled = n * 10 ** decimals;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
};

const NAME_MESSAGE = `Account name must be 1 to ${SAVING_ACCOUNT_NAME_MAX_LENGTH} characters`;
const VALUE_MESSAGE = "Value must be 0 to 9,999,999,999.99 with at most 2 decimals";

type Parsed<T> = { value: T } | { error: string };

const parseName = (v: unknown): Parsed<string> => {
  if (typeof v !== "string") return { error: "Invalid account name" };
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > SAVING_ACCOUNT_NAME_MAX_LENGTH) return { error: NAME_MESSAGE };
  return { value: trimmed };
};

const sendError = (res: Response, err: unknown, fn: string, message: string) => {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error(`${fn}: ${errorMessage(err)}`);
  return res.status(500).json({ message });
};

export const getSavingAccounts = async (req: Request, res: Response) => {
  const user_id = req.user?.id;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const result = await service.getSavingAccounts(user_id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getSavingAccounts", "Failed to get accounts");
  }
};

export const addSavingAccount = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const { name, account_type } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  const parsedName = parseName(name);
  if ("error" in parsedName) return res.status(400).json({ message: parsedName.error });

  if (!isAccountType(account_type)) {
    return res.status(400).json({ message: "Invalid account type" });
  }

  const dto: AddSavingAccountDto = { name: parsedName.value, account_type };

  try {
    const result = await service.addSavingAccount(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addSavingAccount", "Failed to add account");
  }
};

export const updateSavingAccount = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const { name, account_type, archived } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid account id" });
  }
  if ([name, account_type, archived].every((v) => v === undefined)) {
    return res.status(400).json({ message: "Nothing to update" });
  }

  const dto: UpdateSavingAccountDto = { id };

  if (name !== undefined) {
    const parsed = parseName(name);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.name = parsed.value;
  }
  if (account_type !== undefined) {
    if (!isAccountType(account_type)) return res.status(400).json({ message: "Invalid account type" });
    dto.account_type = account_type;
  }
  if (archived !== undefined) {
    if (typeof archived !== "boolean") return res.status(400).json({ message: "archived must be true or false" });
    dto.archived = archived;
  }

  try {
    const result = await service.updateSavingAccount(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateSavingAccount", "Failed to update account");
  }
};

export const deleteSavingAccount = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid account id" });
  }

  try {
    const result = await service.deleteSavingAccount(user_id, id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteSavingAccount", "Failed to delete account");
  }
};

export const getValuations = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const { limit: rawLimit, last_id: rawLastId, last_valuation_date } = req.query;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid account id" });
  }

  const limit = rawLimit === undefined ? DEFAULT_LIMIT : Number(rawLimit);
  if (!isPositiveInt(limit)) {
    return res.status(400).json({ message: "Invalid limit" });
  }

  if ((rawLastId === undefined) !== (last_valuation_date === undefined)) {
    return res.status(400).json({ message: "last_id and last_valuation_date must be sent together" });
  }

  const last_id = rawLastId === undefined ? undefined : Number(rawLastId);
  if (last_id !== undefined && !isPositiveInt(last_id)) {
    return res.status(400).json({ message: "Invalid last_id" });
  }
  if (last_valuation_date !== undefined && !isDay(last_valuation_date)) {
    return res.status(400).json({ message: "Invalid last_valuation_date" });
  }

  const dto: GetAccountValuationsDto = {
    limit: Math.min(limit, MAX_LIMIT),
    last_id,
    last_valuation_date: last_valuation_date as string | undefined,
  };

  try {
    const result = await service.getValuations(user_id, id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getValuations", "Failed to get values");
  }
};

export const addValuation = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const { valuation_date, value } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid account id" });
  }
  if (!isDay(valuation_date)) {
    return res.status(400).json({ message: "Invalid date, use YYYY-MM-DD" });
  }
  if (valuation_date > latestAllowedDay()) {
    return res.status(400).json({ message: "The date can't be in the future" });
  }
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > MAX_VALUE ||
    !hasMaxDecimals(value, 2)
  ) {
    return res.status(400).json({ message: VALUE_MESSAGE });
  }

  const dto: AddAccountValuationDto = { account_id: id, valuation_date, value };

  try {
    const result = await service.addValuation(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addValuation", "Failed to save value");
  }
};

export const deleteValuation = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const valuationId = Number(req.params.valuationId);

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid account id" });
  }
  if (!isPositiveInt(valuationId)) {
    return res.status(400).json({ message: "Invalid value id" });
  }

  try {
    const result = await service.deleteValuation(user_id, id, valuationId);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteValuation", "Failed to delete value");
  }
};
