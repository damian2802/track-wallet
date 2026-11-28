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

export const getUserTransactions = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const dto = parse(listQuerySchema, req.query);
    const result = await service.getUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getUserTransactions", "Failed to get transactions");
  }
};

export const addUserTransactions = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const dto = parse(addTransactionSchema, req.body);
    const result = await service.addUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addUserTransactions", "Failed to add transaction");
  }
};

export const updateUserTransactions = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const id = parse(transactionIdSchema, req.params.id);
    const dto = { id, ...parse(updateTransactionSchema, req.body) };
    const result = await service.updateUserTransactions(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateUserTransactions", "Failed to update transaction");
  }
};

export const deleteUserTransactions = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const id = parse(transactionIdSchema, req.params.id);
    const result = await service.deleteUserTransactions(user_id, id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteUserTransactions", "Failed to delete transaction");
  }
};
