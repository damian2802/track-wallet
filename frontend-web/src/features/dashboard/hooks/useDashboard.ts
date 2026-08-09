//frontend-web\src\features\dashboard\hooks\useDashboard.ts
import { useEffect, useState } from "react";
import { getDashboardData } from "../api/dashboardApi";
import { GetDashboardDataResponse } from "@project/shared-types";

export function useDashboard() {
  const [data, setData] = useState<GetDashboardDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      
      try {
        setLoading(true);

        const result = await getDashboardData();

        setData(result);
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  return {
    data,
    loading,
    error,
  };
}