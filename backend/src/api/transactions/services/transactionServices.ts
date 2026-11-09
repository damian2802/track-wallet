// backend\src\api\transactions\services\transactionServices.ts
import * as repo from "../repositories/transactionRepos.js";
import * as categoryService from "../../categories/services/categoryServices.js";
import { HttpError } from "../../../utils/httpError.js";
import {
  AddUserTransactionsDto,
  DeleteUserTransactionsResponse,
  GetUserCategories,
  GetUserTransactionsDto,
  GetUserTransactionsResponse,
  Transaction,
  UpdateUserTransactionsDto,
} from "@project/shared-types";

const assertUserCategory = categoryService.assertUserCategory;

export const getUserTransactions = async (user_id: string, dto: GetUserTransactionsDto): Promise<GetUserTransactionsResponse> =>
  repo.getUserTransactions(user_id, dto);

export const getUserTransactionById = async (user_id: string, id: number): Promise<Transaction> => {
  const result = await repo.getUserTransactionById(user_id, id);
  if (!result) throw new HttpError(404, "Transaction not found");

  return result;
};

export const addUserTransactions = async (user_id: string, dto: AddUserTransactionsDto): Promise<Transaction> => {
  await assertUserCategory(user_id, dto.category_id);
  const saved = await repo.addUserTransactions(user_id, dto);

  return getUserTransactionById(user_id, saved.id);
};

// Kept for GET /api/transactions/categories until web and mobile use /api/categories.
export const getUserCategories = async (user_id: string): Promise<GetUserCategories[]> =>
  categoryService.getUserCategoryList(user_id);

export const updateUserTransactions = async (user_id: string, dto: UpdateUserTransactionsDto): Promise<Transaction> => {
  if (dto.category_id !== undefined) {
    await assertUserCategory(user_id, dto.category_id);
  }

  const saved = await repo.updateUserTransactions(user_id, dto);
  if (!saved) throw new HttpError(404, "Transaction not found");

  return getUserTransactionById(user_id, saved.id);
};

export const deleteUserTransactions = async (user_id: string, id: number): Promise<DeleteUserTransactionsResponse> => {
  const result = await repo.deleteUserTransactions(user_id, id);
  if (!result) throw new HttpError(404, "Transaction not found");

  return result;
};
