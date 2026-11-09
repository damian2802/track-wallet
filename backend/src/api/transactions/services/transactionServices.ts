// backend\src\api\transactions\services\transactionServices.ts
import * as repo from "../repositories/transactionRepos.js";
import {
  AddUserTransactionsDto,
  CategoryType,
  DeleteUserTransactionsResponse,
  GetDashboardDataResponse,
  GetUserCategories,
  GetUserTransactionsDto,
  GetUserTransactionsResponse,
  Transaction,
  UpdateUserTransactionsDto,
} from "@project/shared-types";

const DEFAULT_CATEGORIES: { name: string; type: CategoryType }[] = [
  { name: "Salary", type: "INCOME" },
  { name: "Subscription", type: "EXPENSE" },
  { name: "Dept", type: "EXPENSE" },
  { name: "Saving", type: "EXPENSE" },
  { name: "Investment", type: "EXPENSE" },
  { name: "Food & Drinks", type: "EXPENSE" },
  { name: "Travel & Transport", type: "EXPENSE" },
  { name: "Car Maintainance", type: "EXPENSE" },
  { name: "Personal Care", type: "EXPENSE"},
];

const assertUserCategory = async (user_id: string, category_id: number) => {
  if (!(await repo.userCategoryExists(user_id, category_id))) {
    throw Object.assign(new Error("Category not found"), { statusCode: 404 });
  }
};

export const createInitialCategories = async (user_id: string) =>
  repo.insertCategories(user_id, DEFAULT_CATEGORIES);

export const getUserTransactions = async (user_id: string, dto: GetUserTransactionsDto): Promise<GetUserTransactionsResponse> =>
  repo.getUserTransactions(user_id, dto);

export const getUserTransactionById = async (user_id: string, id: number): Promise<Transaction> => {
  const result = await repo.getUserTransactionById(user_id, id);
  if (!result) throw Object.assign(new Error("Transaction not found"), { statusCode: 404 });

  return result;
};

export const addUserTransactions = async (user_id: string, dto: AddUserTransactionsDto): Promise<Transaction> => {
  await assertUserCategory(user_id, dto.category_id);
  const saved = await repo.addUserTransactions(user_id, dto);

  return getUserTransactionById(user_id, saved.id);
};

export const getUserCategories = async (user_id: string): Promise<GetUserCategories[]> =>
  repo.getUserCategories(user_id);

export const updateUserTransactions = async (user_id: string, dto: UpdateUserTransactionsDto): Promise<Transaction> => {
  if (dto.category_id !== undefined) {
    await assertUserCategory(user_id, dto.category_id);
  }

  const saved = await repo.updateUserTransactions(user_id, dto);
  if (!saved) throw Object.assign(new Error("Transaction not found"), { statusCode: 404 });

  return getUserTransactionById(user_id, saved.id);
};

export const deleteUserTransactions = async (user_id: string, id: number): Promise<DeleteUserTransactionsResponse> => {
  const result = await repo.deleteUserTransactions(user_id, id);
  if (!result) throw Object.assign(new Error("Transaction not found"), { statusCode: 404 });

  return result;
};

export const getDashboardData = async (user_id: string, month?: string): Promise<GetDashboardDataResponse> => {
  const [incomeStr, expenseStr] = await Promise.all([
    repo.getTotalAmount(user_id, 'INCOME', month),
    repo.getTotalAmount(user_id, 'EXPENSE', month),
  ]);

  const total_income = parseFloat(incomeStr);
  const total_expense = parseFloat(expenseStr);
  const total_balance = Math.round((total_income - total_expense) * 100) / 100;

  return {
    total_income,
    total_expense,
    total_balance,
  };
};
