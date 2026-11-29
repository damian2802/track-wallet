// backend\src\api\savingAccounts\controllers\savingAccountControllers.ts
import { Request, Response } from "express";
import * as service from "../services/savingAccountServices.js";
import { sendError } from "../../../utils/httpError.js";
import { parse } from "../../../utils/validation.js";
import {
  accountIdSchema,
  addSavingAccountSchema,
  addValuationSchema,
  updateSavingAccountSchema,
  valuationIdSchema,
  valuationsQuerySchema,
} from "../schemas/savingAccountSchemas.js";

export const getSavingAccounts = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const result = await service.getSavingAccounts(userId);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getSavingAccounts", "Failed to get accounts");
  }
};

export const addSavingAccount = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const dto = parse(addSavingAccountSchema, req.body);
    const result = await service.addSavingAccount(userId, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addSavingAccount", "Failed to add account");
  }
};

export const updateSavingAccount = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const id = parse(accountIdSchema, req.params.id);
    const dto = { id, ...parse(updateSavingAccountSchema, req.body) };
    const result = await service.updateSavingAccount(userId, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateSavingAccount", "Failed to update account");
  }
};

export const deleteSavingAccount = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const id = parse(accountIdSchema, req.params.id);
    const result = await service.deleteSavingAccount(userId, id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteSavingAccount", "Failed to delete account");
  }
};

export const getValuations = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const id = parse(accountIdSchema, req.params.id);
    const dto = parse(valuationsQuerySchema, req.query);
    const result = await service.getValuations(userId, id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getValuations", "Failed to get values");
  }
};

export const addValuation = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const accountId = parse(accountIdSchema, req.params.id);
    const dto = { account_id: accountId, ...parse(addValuationSchema, req.body) };
    const result = await service.addValuation(userId, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addValuation", "Failed to save value");
  }
};

export const deleteValuation = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const id = parse(accountIdSchema, req.params.id);
    const valuationId = parse(valuationIdSchema, req.params.valuationId);
    const result = await service.deleteValuation(userId, id, valuationId);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteValuation", "Failed to delete value");
  }
};
