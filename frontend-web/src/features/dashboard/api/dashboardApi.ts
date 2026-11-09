// frontend-web\src\features\dashboard\api\dashboardApi.ts
import { GetDashboardDataResponse } from "@project/shared-types";
import api from "../../../lib/api";

const dashboardUrl = '/api/dashboard';

export const getDashboardData = async (month?: string): Promise<GetDashboardDataResponse> => {
  const res = await api.get(dashboardUrl, {
    params: month ? { month } : undefined,
  });

  return res.data;
};
