// backend\src\api\transactions\controllers\transactionControllers.ts
import { Request, Response } from "express";
import * as service from "../services/transactionServices.js";
import { AddUserTransactionsDto, GetUserTransactionsDto, UpdateUserTransactionsDto } from "@project/shared-types";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// transactions.amount is NUMERIC(12,2): at most 10 digits before the decimal point.
const MAX_AMOUNT = 9_999_999_999.99;

const isPositiveInt = (n: number) => Number.isInteger(n) && n > 0;
const isPositiveNumber = (n: number) => Number.isFinite(n) && n > 0;
const isValidAmount = (n: number) => isPositiveNumber(n) && n <= MAX_AMOUNT;
const AMOUNT_MESSAGE = "Amount must be a positive number up to 9,999,999,999.99";
const isValidDate = (s: unknown) => typeof s === "string" && !Number.isNaN(Date.parse(s));

const sendError = (res: Response, err: any, fn: string, message: string) => {
  if (typeof err.statusCode === "number") {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error(`${fn}: ${err.message}`);
  return res.status(500).json({ message });
};

export const getUserTransactions = async (req: Request, res: Response) => {
  const user_id = (req as any).user?.id;
  const { limit: rawLimit, last_id: rawLastId, last_transaction_date } = req.query;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  const limit = rawLimit === undefined ? DEFAULT_LIMIT : Number(rawLimit);
  if (!isPositiveInt(limit)) {
    return res.status(400).json({ message: "Invalid limit" });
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

  const dto: GetUserTransactionsDto = {
    last_id,
    last_transaction_date: last_transaction_date as string | undefined,
    limit: Math.min(limit, MAX_LIMIT),
  };

  try {
    const result = await service.getUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err: any) {
    return sendError(res, err, "getUserTransactions", "Failed to get transactions");
  }
};


export const getUserCategories = async (req: Request, res: Response) => {
  const user_id = (req as any).user?.id;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const result = await service.getUserCategories(user_id);
    res.status(200).json(result);
  } catch (err: any) {
    return sendError(res, err, "getUserCategories", "Failed to get categories");
  }
};


export const addUserTransactions = async (req: Request, res: Response) => {
  const user_id = (req as any).user?.id;
  const { category_id, description, amount, transaction_date } = req.body ?? {};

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

  const dto: AddUserTransactionsDto = {
    category_id: Number(category_id),
    description,
    amount: Number(amount),
    transaction_date,
  };

  try {
    const result = await service.addUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err: any) {
    return sendError(res, err, "addUserTransactions", "Failed to add transaction");
  }
};

export const updateUserTransactions = async (req: Request, res: Response) => {
  const user_id = (req as any).user?.id;
  const id = Number(req.params.id);
  const { category_id, description, amount, transaction_date } = req.body ?? {};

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
  if ([category_id, description, amount, transaction_date].every((v) => v === undefined)) {
    return res.status(400).json({ message: "Nothing to update" });
  }

  const dto: UpdateUserTransactionsDto = {
    id,
    category_id: category_id === undefined ? undefined : Number(category_id),
    description,
    amount: amount === undefined ? undefined : Number(amount),
    transaction_date,
  };

  try {
    const result = await service.updateUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err: any) {
    return sendError(res, err, "updateUserTransactions", "Failed to update transaction");
  }
};

export const deleteUserTransactions = async (req: Request, res: Response) => {
  const user_id = (req as any).user?.id;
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
  } catch (err: any) {
    return sendError(res, err, "deleteUserTransactions", "Failed to delete transaction");
  }
};

export const getDashboardData = async (req: Request, res: Response) => {
  const user_id = (req as any).user?.id;
  const month = req.query.month;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (month !== undefined && !isValidDate(month)) {
    return res.status(400).json({ message: "Invalid month" });
  }

  try {
    const result = await service.getDashboardData(user_id, month as string | undefined);
    res.status(200).json(result);
  } catch (err: any) {
    return sendError(res, err, "getDashboardData", "Failed to get dashboard data");
  }
}
