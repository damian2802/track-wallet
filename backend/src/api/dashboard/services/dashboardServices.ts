import * as repo from "../repositories/dashboardRepos.js";
import * as savingAccountService from "../../savingAccounts/services/savingAccountServices.js";
import {
  CATEGORY_COLOR_SLOTS,
  GetCategoryBreakdownDto,
  GetCategoryBreakdownResponse,
  GetDashboardDataResponse,
} from "@project/shared-types/dashboard";

const round2 = (n: number) => Math.round(n * 100) / 100;

// income - expense - saving for one month, or all time without a month.
const getTotals = async (user_id: string, month?: string) => {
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

  return { total_income, total_expense, total_saving, total_balance };
};

export const getDashboardData = async (user_id: string, month?: string): Promise<GetDashboardDataResponse> => {
  const [totals, allTime, accountValue] = await Promise.all([
    getTotals(user_id, month),
    month ? getTotals(user_id) : null,
    savingAccountService.getTotalAccountValue(user_id),
  ]);

  // Net worth is always all time: cash on hand plus what the accounts are worth.
  const balance = (allTime ?? totals).total_balance;

  return { ...totals, net_worth: round2(balance + accountValue) };
};

export const getCategoryBreakdown = async (
  user_id: string,
  dto: GetCategoryBreakdownDto
): Promise<GetCategoryBreakdownResponse> => {
  const rows = await repo.getCategoryBreakdown(user_id, dto.type, dto.month);
  const total = round2(rows.reduce((sum, r) => sum + Number(r.total), 0));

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
