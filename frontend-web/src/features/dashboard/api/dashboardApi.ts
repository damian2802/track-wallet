// frontend-web\src\features\dashboard\api\dashboardApi.ts
import type {
  CategoryBreakdownType,
  GetCategoryBreakdownResponse,
  GetDashboardDataResponse,
} from "@project/shared-types/dashboard";
import type { FuelStats, Vehicle } from "@project/shared-types/vehicles";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import type { GetUpcomingRecurringResponse } from "@project/shared-types/recurring";
import api from "../../../lib/api";

const dashboardUrl = '/api/dashboard';

export const getDashboardData = async (month?: string): Promise<GetDashboardDataResponse> => {
  const res = await api.get(dashboardUrl, {
    params: month ? { month } : undefined,
  });

  return res.data;
};

// Accounts for the Accounts section, from the saving accounts module.
export const getSavingAccounts = async (): Promise<SavingAccount[]> => {
  const res = await api.get("/api/saving-accounts");
  return res.data;
};

// Cars, only to know whether to show the Vehicles section.
export const getVehicles = async (): Promise<Vehicle[]> => {
  const res = await api.get("/api/vehicles");
  return res.data;
};

// All cars together; month is "YYYY-MM", left out for all time.
export const getAllFuelStats = async (month?: string): Promise<FuelStats> => {
  const res = await api.get("/api/vehicles/fuel-stats", { params: month ? { month } : undefined });
  return res.data;
};

// Recurring items due in the next days and this month's recurring totals, from the recurring module.
export const getUpcomingRecurring = async (days = 7): Promise<GetUpcomingRecurringResponse> => {
  const res = await api.get("/api/recurring/upcoming", { params: { days } });
  return res.data;
};

// Expenses or income per category; month is "YYYY-MM-DD" (any day), left out for all time.
export const getCategoryBreakdown = async (
  type: CategoryBreakdownType,
  month?: string
): Promise<GetCategoryBreakdownResponse> => {
  const res = await api.get("/api/dashboard/categories", { params: month ? { type, month } : { type } });
  return res.data;
};
