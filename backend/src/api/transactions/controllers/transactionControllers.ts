// backend\src\api\transactions\controllers\transactionControllers.ts
import { Request, Response } from "express";
import * as service from "../services/transactionServices.js";
import { sendError } from "../../../utils/httpError.js";
import { parse } from "../../../utils/validation.js";
import {
  addTransactionSchema,
  listQuerySchema,
  transactionIdSchema,
  updateTransactionSchema,
} from "../schemas/transactionSchemas.js";

export const getTransactions = async (req: Request, res: Response) => {
  const user_id = req.user.id;

  try {
    const dto = parse(listQuerySchema, req.query);
    const result = await service.getTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getTransactions", "Failed to get transactions");
  }
};

export const addTransaction = async (req: Request, res: Response) => {
  const user_id = req.user.id;

  try {
    const dto = parse(addTransactionSchema, req.body);
    const result = await service.addTransaction(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addTransaction", "Failed to add transaction");
  }
};

export const updateTransaction = async (req: Request, res: Response) => {
  const user_id = req.user.id;

  try {
    const id = parse(transactionIdSchema, req.params.id);
    const dto = { id, ...parse(updateTransactionSchema, req.body) };
    const result = await service.updateTransaction(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateTransaction", "Failed to update transaction");
  }
};

export const deleteTransaction = async (req: Request, res: Response) => {
  const user_id = req.user.id;

  try {
    const id = parse(transactionIdSchema, req.params.id);
    const result = await service.deleteTransaction(user_id, id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteTransaction", "Failed to delete transaction");
  }
};
