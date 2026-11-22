//frontend-web\src\features\dashboard\hooks\useDashboard.ts
import { useEffect, useState } from "react";
import { getDashboardData } from "../api/dashboardApi";
import { GetDashboardDataResponse } from "@project/shared-types/dashboard";
import { formatAmount } from "../../../shared/utils/format";
import { getErrorMessage } from "../../../lib/getErrorMessage";
import { currentMonth, formatMonth, shiftMonth, toApiMonth } from "../../../shared/utils/month";

export function useDashboard() {
  const [data, setData] = useState<GetDashboardDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // "YYYY-MM", or null for all time.
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  useEffect(() => {
    // Ignore a response that arrives after the screen has unmounted or the
    // month changed again, so an old month can't overwrite a newer one.
    let ignore = false;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");
        const result = await getDashboardData(selectedMonth ? toApiMonth(selectedMonth) : undefined);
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
  }, [selectedMonth]);

  const isAllTime = selectedMonth === null;

  const handlePreviousMonth = () => {
    if (selectedMonth) setSelectedMonth(shiftMonth(selectedMonth, -1));
  };

  const handleNextMonth = () => {
    if (selectedMonth) setSelectedMonth(shiftMonth(selectedMonth, 1));
  };

  // Switches between "All time" and the current month.
  const handleToggleAllTime = () => setSelectedMonth(isAllTime ? currentMonth() : null);

  return {
    incomeLabel: data ? formatAmount(data.total_income) : "",
    expenseLabel: data ? formatAmount(data.total_expense) : "",
    savingLabel: data ? formatAmount(data.total_saving) : "",
    balanceLabel: data ? formatAmount(data.total_balance) : "",
    netWorthLabel: data ? formatAmount(data.net_worth) : "",
    hasData: data !== null,
    loading,
    error,
    selectedMonth,
    monthLabel: selectedMonth ? formatMonth(selectedMonth) : "All time",
    toggleLabel: isAllTime ? "This month" : "All time",
    canGoToPreviousMonth: !isAllTime,
    // No months in the future.
    canGoToNextMonth: selectedMonth !== null && selectedMonth < currentMonth(),
    handlePreviousMonth,
    handleNextMonth,
    handleToggleAllTime,
  };
}
