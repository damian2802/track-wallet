// backend\src\api\categories\controllers\categoryControllers.ts
import { Request, Response } from "express";
import * as service from "../services/categoryServices.js";
import { sendError } from "../../../utils/httpError.js";
import { parse } from "../../../utils/validation.js";
import {
  addCategorySchema,
  categoryIdSchema,
  deleteCategorySchema,
  updateCategorySchema,
} from "../schemas/categorySchemas.js";

export const getCategories = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const result = await service.getCategories(user_id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getCategories", "Failed to get categories");
  }
};

export const addCategory = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const dto = parse(addCategorySchema, req.body);
    const result = await service.addCategory(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addCategory", "Failed to add category");
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const id = parse(categoryIdSchema, req.params.id);
    const dto = { id, ...parse(updateCategorySchema, req.body) };
    const result = await service.updateCategory(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateCategory", "Failed to update category");
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const dto = parse(deleteCategorySchema, { ...req.query, id: req.params.id });
    const result = await service.deleteCategory(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteCategory", "Failed to delete category");
  }
};
