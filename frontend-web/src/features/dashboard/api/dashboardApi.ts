// frontend-web\src\features\dashboard\api\dashboardApi.ts
import { GetDashboardDataResponse } from "@project/shared-types";
import api from "../../../lib/api";

const transactionUrl = '/api/transactions';

export const getDashboardData = async (month?: string): Promise<GetDashboardDataResponse> => {
  const res = await api.get(`${transactionUrl}/dashboard`, {
    params: month ? { month } : undefined,
  });

  return res.data;
};
