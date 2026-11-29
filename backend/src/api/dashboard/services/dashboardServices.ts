import * as repo from "../repositories/dashboardRepos.js";
import * as savingAccountService from "../../savingAccounts/services/savingAccountServices.js";
import {
  CATEGORY_COLOR_SLOTS,
  GetCategoryBreakdownDto,
  GetCategoryBreakdownResponse,
  GetDashboardDataResponse,
} from "@project/shared-types/dashboard";
import { round } from "../../../utils/math.js";

// income - expense - saving for one month, or all time without a month.
const getTotals = async (userId: string, month?: string) => {
  const [incomeStr, expenseStr, savingStr] = await Promise.all([
    repo.getTotalAmount(userId, 'INCOME', month),
    repo.getTotalAmount(userId, 'EXPENSE', month),
    repo.getTotalAmount(userId, 'SAVING', month),
  ]);

  const totalIncome = parseFloat(incomeStr);
  const totalExpense = parseFloat(expenseStr);
  const totalSaving = parseFloat(savingStr);

  // Saved money isn't spent, but it's no longer cash on hand either.
  const totalBalance = round(totalIncome - totalExpense - totalSaving, 2);

  return { total_income: totalIncome, total_expense: totalExpense, total_saving: totalSaving, total_balance: totalBalance };
};

export const getDashboardData = async (userId: string, month?: string): Promise<GetDashboardDataResponse> => {
  const [totals, allTime, accountValue] = await Promise.all([
    getTotals(userId, month),
    month ? getTotals(userId) : null,
    savingAccountService.getTotalAccountValue(userId),
  ]);

  // Net worth is always all time: cash on hand plus what the accounts are worth.
  const balance = (allTime ?? totals).total_balance;

  return { ...totals, net_worth: round(balance + accountValue, 2) };
};

export const getCategoryBreakdown = async (
  userId: string,
  dto: GetCategoryBreakdownDto
): Promise<GetCategoryBreakdownResponse> => {
  const rows = await repo.getCategoryBreakdown(userId, dto.type, dto.month);
  const total = round(rows.reduce((sum, r) => sum + Number(r.total), 0), 2);

  return {
    type: dto.type,
    month: dto.month ?? null,
    total,
    categories: rows.map((r) => {
      const amount = Number(r.total);
      const slot = Number(r.slot);
      return {
        category_id: r.category_id,
        category_name: r.category_name,
        total: amount,
        transaction_count: r.transaction_count,
        share: total === 0 ? 0 : Math.round((amount / total) * 1000) / 10,
        color_slot: slot <= CATEGORY_COLOR_SLOTS ? slot : null,
      };
    }),
  };
};
