// backend\src\api\transactions\services\transactionServices.ts
import * as repo from "../repositories/transactionRepos.js";
import { AddUserTransactionsDto, GetDashboardDataResponse, GetUserTransactionsDto, UpdateUserTransactionsDto } from "@project/shared-types";

export const getUserTransactions = async (user_id: string, dto: GetUserTransactionsDto) => 
  repo.getUserTransactions(user_id, dto);

export const addUserTransactions = async (user_id: string, dto: AddUserTransactionsDto) => 
  repo.addUserTransactions(user_id, dto);

export const getUserCategories = async (user_id: string) => 
  repo.getUserCategories(user_id);

export const updateUserTransactions = async (user_id: string, dto: UpdateUserTransactionsDto) => 
  repo.updateUserTransactions(user_id, dto);

export const deleteUserTransactions = async (user_id: string, id: number) =>
  repo.deleteUserTransactions(user_id, id);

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