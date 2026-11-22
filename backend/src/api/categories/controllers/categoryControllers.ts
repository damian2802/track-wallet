// backend\src\api\categories\controllers\categoryControllers.ts
import { Request, Response } from "express";
import * as service from "../services/categoryServices.js";
import { HttpError, errorMessage } from "../../../utils/httpError.js";
import {
  AddCategoryDto,
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_TYPES,
  CategoryType,
  DeleteCategoryDto,
  UpdateCategoryDto,
} from "@project/shared-types/categories";

const isPositiveInt = (n: number) => Number.isInteger(n) && n > 0;
const isCategoryType = (v: unknown): v is CategoryType =>
  typeof v === "string" && (CATEGORY_TYPES as readonly string[]).includes(v);

const NAME_LENGTH_MESSAGE = `Category name must be 1 to ${CATEGORY_NAME_MAX_LENGTH} characters`;

// Returns an error message, or null when the (already trimmed) name is valid.
const nameError = (name: unknown): string | null => {
  if (typeof name !== "string") return "Invalid category name";
  const trimmed = name.trim();
  if (trimmed.length === 0 || trimmed.length > CATEGORY_NAME_MAX_LENGTH) return NAME_LENGTH_MESSAGE;
  return null;
};

const sendError = (res: Response, err: unknown, fn: string, message: string) => {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error(`${fn}: ${errorMessage(err)}`);
  return res.status(500).json({ message });
};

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
  const { category_name, category_type } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  const nameMessage = nameError(category_name);
  if (nameMessage) {
    return res.status(400).json({ message: nameMessage });
  }
  if (!isCategoryType(category_type)) {
    return res.status(400).json({ message: "Invalid category type" });
  }

  const dto: AddCategoryDto = {
    category_name: (category_name as string).trim(),
    category_type,
  };

  try {
    const result = await service.addCategory(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addCategory", "Failed to add category");
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const { category_name, category_type } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid category id" });
  }
  if (category_name === undefined && category_type === undefined) {
    return res.status(400).json({ message: "Nothing to update" });
  }
  if (category_name !== undefined) {
    const nameMessage = nameError(category_name);
    if (nameMessage) {
      return res.status(400).json({ message: nameMessage });
    }
  }
  if (category_type !== undefined && !isCategoryType(category_type)) {
    return res.status(400).json({ message: "Invalid category type" });
  }

  const dto: UpdateCategoryDto = {
    id,
    category_name: category_name === undefined ? undefined : (category_name as string).trim(),
    category_type,
  };

  try {
    const result = await service.updateCategory(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateCategory", "Failed to update category");
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const { reassign_to: rawReassignTo, delete_transactions: rawDeleteTransactions } = req.query;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid category id" });
  }

  const reassign_to = rawReassignTo === undefined ? undefined : Number(rawReassignTo);
  if (reassign_to !== undefined && !isPositiveInt(reassign_to)) {
    return res.status(400).json({ message: "Invalid reassign_to" });
  }
  if (rawDeleteTransactions !== undefined && rawDeleteTransactions !== "true" && rawDeleteTransactions !== "false") {
    return res.status(400).json({ message: "delete_transactions must be true or false" });
  }

  const delete_transactions = rawDeleteTransactions === "true";
  if (reassign_to !== undefined && delete_transactions) {
    return res.status(400).json({ message: "Send either reassign_to or delete_transactions, not both" });
  }
  if (reassign_to === id) {
    return res.status(400).json({ message: "Transactions can't be moved to the category being deleted" });
  }

  const dto: DeleteCategoryDto = { id, reassign_to, delete_transactions };

  try {
    const result = await service.deleteCategory(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteCategory", "Failed to delete category");
  }
};
