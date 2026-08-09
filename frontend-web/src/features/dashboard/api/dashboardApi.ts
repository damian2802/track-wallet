// frontend-web\src\features\dashboard\api\dashboardApi.ts
import { GetDashboardDataResponse } from "@project/shared-types";
import axios from "axios";
const transactionUrl = '/api/transactions';

export const getDashboardData = async (month?: string): Promise<GetDashboardDataResponse> => {
  const res = await axios.get(`${transactionUrl}/dashboard`, {
    params: month ? { month } : undefined,
    withCredentials: true,
  });

  return res.data;
};
