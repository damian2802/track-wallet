// backend\src\api\dashboard\services\dashboardServices.ts
import * as repo from "../repositories/dashboardRepos.js";
import { GetDashboardDataResponse } from "@project/shared-types";

const round2 = (n: number) => Math.round(n * 100) / 100;

export const getDashboardData = async (user_id: string, month?: string): Promise<GetDashboardDataResponse> => {
  const [incomeStr, expenseStr, savingStr] = await Promise.all([
    repo.getTotalAmount(user_id, 'INCOME', month),
    repo.getTotalAmount(user_id, 'EXPENSE', month),
    repo.getTotalAmount(user_id, 'SAVING', month),
  ]);

  const total_income = parseFloat(incomeStr);
  const total_expense = parseFloat(expenseStr);
  const total_saving = parseFloat(savingStr);

  // Saved money isn't spent, but it's no longer cash on hand either.
  const total_balance = round2(total_income - total_expense - total_saving);

  return {
    total_income,
    total_expense,
    total_saving,
    total_balance,
  };
};
