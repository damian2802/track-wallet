//frontend-web\src\features\dashboard\hooks\useDashboard.ts
import { useEffect, useState } from "react";
import { getDashboardData } from "../api/dashboardApi";
import { GetDashboardDataResponse } from "@project/shared-types";
import { formatAmount } from "../../../shared/utils/format";
import { getErrorMessage } from "../../../lib/getErrorMessage";

export function useDashboard() {
  const [data, setData] = useState<GetDashboardDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Ignore a response that arrives after the screen has unmounted.
    let ignore = false;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const result = await getDashboardData();
        if (!ignore) setData(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load dashboard"));
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchDashboard();
    return () => {
      ignore = true;
    };
  }, []);

  return {
    incomeLabel: data ? formatAmount(data.total_income) : "",
    expenseLabel: data ? formatAmount(data.total_expense) : "",
    savingLabel: data ? formatAmount(data.total_saving) : "",
    balanceLabel: data ? formatAmount(data.total_balance) : "",
    hasData: data !== null,
    loading,
    error,
  };
}
