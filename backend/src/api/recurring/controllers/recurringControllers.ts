// backend\src\api\recurring\controllers\recurringControllers.ts
import { Request, Response } from "express";
import * as service from "../services/recurringServices.js";
import { sendError } from "../../../utils/httpError.js";
import { parse } from "../../../utils/validation.js";
import {
  addRecurringSchema,
  previewQuerySchema,
  recurringIdSchema,
  updateRecurringSchema,
  upcomingQuerySchema,
} from "../schemas/recurringSchemas.js";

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
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const dto = parse(upcomingQuerySchema, req.query);
    const result = await service.getUpcomingRecurring(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getUpcomingRecurring", "Failed to get upcoming recurring items");
  }
};

export const previewRecurring = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const dto = parse(previewQuerySchema, req.query);
    const result = await service.previewRecurring(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "previewRecurring", "Failed to work out the dates");
  }
};

export const addRecurring = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const dto = parse(addRecurringSchema, req.body);
    const result = await service.addRecurring(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addRecurring", "Failed to add recurring item");
  }
};

export const updateRecurring = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const id = parse(recurringIdSchema, req.params.id);
    const dto = { id, ...parse(updateRecurringSchema, req.body) };
    const result = await service.updateRecurring(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateRecurring", "Failed to update recurring item");
  }
};

export const deleteRecurring = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const id = parse(recurringIdSchema, req.params.id);
    const result = await service.deleteRecurring(user_id, id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteRecurring", "Failed to delete recurring item");
  }
};
