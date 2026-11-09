// backend\src\api\dashboard\services\dashboardServices.ts
import * as repo from "../repositories/dashboardRepos.js";
import { GetDashboardDataResponse } from "@project/shared-types";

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
