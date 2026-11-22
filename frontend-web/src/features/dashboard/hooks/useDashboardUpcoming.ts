import { useEffect, useState } from "react";
import type { GetUpcomingRecurringResponse } from "@project/shared-types/recurring";
import { getUpcomingRecurring } from "../api/dashboardApi";
import { toUpcomingItems, toUpcomingTotals } from "../utils/upcomingView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

const UPCOMING_DAYS = 7;

// The Upcoming section: recurring items due in the next 7 days and what the
// recurring items add up to this month. Always from today, so it ignores the month filter.
export function useDashboardUpcoming() {
  const [data, setData] = useState<GetUpcomingRecurringResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchUpcoming = async () => {
      try {
        const result = await getUpcomingRecurring(UPCOMING_DAYS);
        if (!ignore) setData(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load upcoming recurring items"));
      }
    };

    fetchUpcoming();
    return () => {
      ignore = true;
    };
  }, []);

  const hasMonthTotals =
    data !== null && (data.month_income > 0 || data.month_expense > 0 || data.month_saving > 0);

  return {
    items: data ? toUpcomingItems(data.items) : [],
    totalItems: data ? toUpcomingTotals(data) : [],
    // Hidden until something repeats (the Recurring page explains how to add one).
    hasRecurring: data !== null && (data.items.length > 0 || hasMonthTotals),
    emptyLabel: `Nothing due in the next ${UPCOMING_DAYS} days.`,
    note: `Next ${UPCOMING_DAYS} days`,
    error,
  };
}
